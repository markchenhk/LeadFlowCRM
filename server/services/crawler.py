#!/usr/bin/env python3
import sys
import json
import requests
from bs4 import BeautifulSoup
import re
import time
import urllib.parse
from urllib.robotparser import RobotFileParser
import tempfile
import os

class EmailCrawler:
    def __init__(self):
        self.email_pattern = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'LeadCrawler-Bot/1.0 (Business Contact Discovery)'
        })
        self.visited_urls = set()
        self.found_emails = set()
        self.pages_scanned = 0
        
    def is_crawlable(self, url):
        """Check if URL is crawlable according to robots.txt"""
        try:
            parsed_url = urllib.parse.urlparse(url)
            robots_url = f"{parsed_url.scheme}://{parsed_url.netloc}/robots.txt"
            
            rp = RobotFileParser()
            rp.set_url(robots_url)
            rp.read()
            
            return rp.can_fetch('*', url)
        except:
            return True  # If robots.txt is not accessible, assume crawlable
    
    def extract_emails_from_text(self, text, source_url):
        """Extract emails from text content"""
        emails = []
        matches = self.email_pattern.findall(text)
        
        for email in matches:
            email = email.lower().strip()
            # Filter out only automated/system emails, keep business contacts
            if not any(skip in email for skip in [
                'noreply', 'no-reply', 'donotreply', 'notifications',
                'automated', 'system@', 'bounce@', 'mailer-daemon'
            ]):
                emails.append({
                    'email': email,
                    'source': source_url,
                    'name': self.extract_name_near_email(text, email),
                    'title': self.extract_title_near_email(text, email)
                })
        
        return emails
    
    def extract_name_near_email(self, text, email):
        """Try to extract name near email address"""
        # Look for patterns like "John Smith <email>" or "John Smith: email"
        patterns = [
            rf'([A-Z][a-z]+\s+[A-Z][a-z]+)\s*[<:]\s*{re.escape(email)}',
            rf'{re.escape(email)}\s*[>:]\s*([A-Z][a-z]+\s+[A-Z][a-z]+)',
            rf'([A-Z][a-z]+\s+[A-Z][a-z]+).*{re.escape(email)}',
        ]
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(1).strip()
        
        return None
    
    def extract_title_near_email(self, text, email):
        """Try to extract job title near email address"""
        # Look for common title patterns
        title_keywords = [
            'CEO', 'CTO', 'CFO', 'President', 'Director', 'Manager', 'Head of',
            'Vice President', 'VP', 'Founder', 'Co-founder', 'Lead', 'Senior',
            'Junior', 'Assistant', 'Coordinator', 'Specialist', 'Analyst',
            'Engineer', 'Developer', 'Designer', 'Marketing', 'Sales'
        ]
        
        # Find text around email
        email_pos = text.lower().find(email.lower())
        if email_pos == -1:
            return None
            
        # Look 200 chars before and after email
        start = max(0, email_pos - 200)
        end = min(len(text), email_pos + 200)
        context = text[start:end]
        
        for keyword in title_keywords:
            pattern = rf'\b{re.escape(keyword)}[^.]*?\b'
            match = re.search(pattern, context, re.IGNORECASE)
            if match:
                return match.group(0).strip()
        
        return None
    
    def get_internal_links(self, soup, base_url):
        """Extract internal links for crawling"""
        links = set()
        parsed_base = urllib.parse.urlparse(base_url)
        
        # First, try to find links in HTML
        for link in soup.find_all('a', href=True):
            href = link['href']
            absolute_url = urllib.parse.urljoin(base_url, href)
            parsed_url = urllib.parse.urlparse(absolute_url)
            
            # Only include internal links
            if parsed_url.netloc == parsed_base.netloc:
                # Clean up URL (remove fragments, query params for some pages)
                clean_url = f"{parsed_url.scheme}://{parsed_url.netloc}{parsed_url.path}"
                if clean_url not in self.visited_urls and len(links) < 20:  # Limit crawl depth
                    links.add(clean_url)
        
        # If no links found (SPA case), add common contact/about pages
        if len(links) == 0:
            common_pages = [
                '/contact', '/contact.html', '/contact.php',
                '/about', '/about.html', '/about.php',
                '/team', '/team.html', '/staff',
                '/company', '/company.html'
            ]
            
            base_clean = f"{parsed_base.scheme}://{parsed_base.netloc}"
            for page in common_pages:
                potential_url = base_clean + page
                if potential_url not in self.visited_urls:
                    links.add(potential_url)
        
        return list(links)
    
    def crawl_url(self, url):
        """Crawl a single URL and extract emails"""
        if url in self.visited_urls:
            return []
        
        try:
            if not self.is_crawlable(url):
                return []
            
            response = self.session.get(url, timeout=10, allow_redirects=True)
            response.raise_for_status()
            
            self.visited_urls.add(url)
            self.pages_scanned += 1
            
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Remove script and style elements
            for script in soup(["script", "style"]):
                script.decompose()
            
            # Get text content
            text_content = soup.get_text(separator=' ', strip=True)
            
            # Extract emails
            emails = self.extract_emails_from_text(text_content, url)
            
            # Get internal links for further crawling
            internal_links = self.get_internal_links(soup, url)
            
            return emails, internal_links
            
        except Exception as e:
            print(f"Error crawling {url}: {str(e)}", file=sys.stderr)
            return [], []
    
    def crawl_website(self, start_url, max_pages=10):
        """Crawl a website starting from the given URL"""
        urls_to_visit = [start_url]
        all_emails = []
        
        while urls_to_visit and self.pages_scanned < max_pages:
            current_url = urls_to_visit.pop(0)
            
            if current_url in self.visited_urls:
                continue
            
            emails, internal_links = self.crawl_url(current_url)
            all_emails.extend(emails)
            
            # Add new internal links to visit
            for link in internal_links:
                if link not in self.visited_urls and link not in urls_to_visit:
                    urls_to_visit.append(link)
            
            # Respectful delay between requests
            time.sleep(1)
        
        # Remove duplicates and return results
        unique_emails = []
        seen_emails = set()
        
        for email_data in all_emails:
            email = email_data['email']
            if email not in seen_emails:
                seen_emails.add(email)
                unique_emails.append(email_data)
        
        return {
            'emails': unique_emails,
            'pagesScanned': self.pages_scanned,
            'totalUrls': len(self.visited_urls)
        }

def save_results(session_id, results):
    """Save crawl results to temporary file"""
    temp_dir = tempfile.gettempdir()
    result_file = os.path.join(temp_dir, f"crawl_results_{session_id}.json")
    
    with open(result_file, 'w') as f:
        json.dump(results, f)

def get_results(session_id):
    """Get saved crawl results"""
    temp_dir = tempfile.gettempdir()
    result_file = os.path.join(temp_dir, f"crawl_results_{session_id}.json")
    
    try:
        with open(result_file, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        return {'emails': [], 'pagesScanned': 0, 'totalUrls': 0}

def main():
    if len(sys.argv) < 2:
        print("Usage: python crawler.py <url> <session_id> OR python crawler.py --get-results <session_id>")
        sys.exit(1)
    
    if sys.argv[1] == "--get-results":
        if len(sys.argv) < 3:
            print("Session ID required for getting results")
            sys.exit(1)
        
        results = get_results(sys.argv[2])
        print(json.dumps(results))
        return
    
    if len(sys.argv) < 3:
        print("URL and session ID required")
        sys.exit(1)
    
    url = sys.argv[1]
    session_id = sys.argv[2]
    
    try:
        crawler = EmailCrawler()
        results = crawler.crawl_website(url)
        
        # Save results
        save_results(session_id, results)
        
        # Output results for Express to capture
        print(json.dumps(results))
        
    except Exception as e:
        error_result = {
            'error': str(e),
            'emails': [],
            'pagesScanned': 0,
            'totalUrls': 0
        }
        print(json.dumps(error_result), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()

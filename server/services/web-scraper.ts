import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface WebScrapeResult {
  url: string;
  title?: string;
  description?: string;
  content: string;
  success: boolean;
  error?: string;
}

export class WebScraperService {
  async scrapeUrl(url: string): Promise<WebScrapeResult> {
    return new Promise((resolve, reject) => {
      const pythonScript = path.join(__dirname, '../crawl.py');
      
      console.log(`🕷️ Scraping URL: ${url}`);
      
      const pythonProcess = spawn('python3', [pythonScript, url, '--simple']);
      
      let stdout = '';
      let stderr = '';
      
      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          console.error(`❌ Web scraping failed for ${url}:`, stderr);
          resolve({
            url,
            content: '',
            success: false,
            error: stderr || `Process exited with code ${code}`
          });
          return;
        }
        
        try {
          const lines = stdout.trim().split('\n');
          const lastLine = lines[lines.length - 1];
          const result = JSON.parse(lastLine);
          
          console.log(`✅ Successfully scraped ${url} - ${result.content?.length || 0} characters`);
          
          resolve({
            url: result.url || url,
            title: result.title,
            description: result.description,
            content: result.content || '',
            success: true
          });
        } catch (error) {
          console.error(`❌ Failed to parse scraping result for ${url}:`, error);
          resolve({
            url,
            content: stdout,
            success: true
          });
        }
      });
      
      pythonProcess.on('error', (error) => {
        console.error(`❌ Failed to spawn Python process:`, error);
        reject(error);
      });
    });
  }

  extractDomain(url: string): string {
    try {
      const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
      return urlObj.hostname.replace(/^www\./, '');
    } catch (error) {
      return url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    }
  }
}

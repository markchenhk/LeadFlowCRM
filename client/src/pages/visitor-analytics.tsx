import { useQuery } from "@tanstack/react-query";
import { Eye, Monitor, Smartphone, Tablet, Globe, TrendingUp, Users, Activity } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";

interface VisitorAnalytics {
  totalVisitors: number;
  uniqueVisitors: number;
  pageViews: number;
  topPages: Array<{ path: string; views: number }>;
  deviceStats: Array<{ device: string; count: number }>;
  browserStats: Array<{ browser: string; count: number }>;
  dailyStats: Array<{ date: string; visitors: number; pageViews: number }>;
}

const deviceIcons = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
  Unknown: Globe
};

export default function VisitorAnalytics() {
  const { user } = useAuth();
  const [timeRange, setTimeRange] = useState("30");

  // Check if user is admin
  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="text-center py-8">
            <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
            <p className="text-muted-foreground">You don't have admin permissions to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fetch visitor analytics
  const { data: analytics, isLoading } = useQuery<VisitorAnalytics>({
    queryKey: ["/api/admin/visitor-analytics", timeRange],
    queryFn: async () => {
      const response = await fetch(`/api/admin/visitor-analytics?days=${timeRange}`);
      if (!response.ok) {
        throw new Error("Failed to fetch analytics");
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-muted rounded"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const totalBounceRate = analytics?.dailyStats.length 
    ? Math.round(((analytics.pageViews - analytics.uniqueVisitors) / analytics.pageViews) * 100)
    : 0;

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Visitor Analytics</h1>
          <p className="text-muted-foreground mt-1">Monitor website traffic and user behavior</p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Visitors</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-total-visitors">
                  {analytics?.totalVisitors?.toLocaleString() || 0}
                </p>
              </div>
              <Users className="text-blue-500" size={24} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unique Visitors</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-unique-visitors">
                  {analytics?.uniqueVisitors?.toLocaleString() || 0}
                </p>
              </div>
              <Eye className="text-green-500" size={24} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Page Views</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-page-views">
                  {analytics?.pageViews?.toLocaleString() || 0}
                </p>
              </div>
              <Activity className="text-purple-500" size={24} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pages per Session</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-pages-per-session">
                  {analytics && analytics.uniqueVisitors > 0 
                    ? (analytics.pageViews / analytics.uniqueVisitors).toFixed(1)
                    : "0.0"
                  }
                </p>
              </div>
              <TrendingUp className="text-orange-500" size={24} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe size={20} />
              Top Pages
            </CardTitle>
            <CardDescription>Most visited pages on your website</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.topPages?.slice(0, 8).map((page, index) => (
                <div key={page.path} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-medium text-muted-foreground w-4">
                      {index + 1}
                    </span>
                    <span className="text-sm font-medium truncate" title={page.path}>
                      {page.path === "/" ? "Home" : page.path}
                    </span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {page.views.toLocaleString()}
                  </span>
                </div>
              ))}
              {!analytics?.topPages?.length && (
                <p className="text-muted-foreground text-center py-4">No page data available</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Device Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Monitor size={20} />
              Device Breakdown
            </CardTitle>
            <CardDescription>Visitor device preferences</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.deviceStats?.map((device) => {
                const Icon = deviceIcons[device.device as keyof typeof deviceIcons] || Globe;
                const percentage = analytics.totalVisitors > 0 
                  ? ((device.count / analytics.totalVisitors) * 100).toFixed(1)
                  : "0";
                
                return (
                  <div key={device.device} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Icon size={16} className="text-muted-foreground" />
                      <span className="text-sm font-medium">{device.device}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-muted-foreground">
                        {device.count.toLocaleString()}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({percentage}%)
                      </span>
                    </div>
                  </div>
                );
              })}
              {!analytics?.deviceStats?.length && (
                <p className="text-muted-foreground text-center py-4">No device data available</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Browser Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe size={20} />
              Browser Usage
            </CardTitle>
            <CardDescription>Most popular web browsers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.browserStats?.slice(0, 6).map((browser) => {
                const percentage = analytics.totalVisitors > 0 
                  ? ((browser.count / analytics.totalVisitors) * 100).toFixed(1)
                  : "0";
                
                return (
                  <div key={browser.browser} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{browser.browser}</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-muted-foreground">
                        {browser.count.toLocaleString()}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({percentage}%)
                      </span>
                    </div>
                  </div>
                );
              })}
              {!analytics?.browserStats?.length && (
                <p className="text-muted-foreground text-center py-4">No browser data available</p>
              )}
            </div>
          </CardContent>
        </Card>

      </div>

      {/* Daily Trend Chart - Full Width */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp size={20} />
            Daily Traffic Trends
          </CardTitle>
          <CardDescription>Visitor and page view trends over time</CardDescription>
        </CardHeader>
        <CardContent>
          {analytics?.dailyStats?.length ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics.dailyStats.slice().reverse().map(day => ({
                    ...day,
                    date: new Date(day.date).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })
                  }))}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="visitorsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="pageViewsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--secondary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--secondary))" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="date" 
                    className="text-muted-foreground"
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis 
                    className="text-muted-foreground"
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px',
                    }}
                    labelStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    stroke="hsl(var(--primary))"
                    fillOpacity={1}
                    fill="url(#visitorsGradient)"
                    strokeWidth={2}
                    name="Unique Visitors"
                  />
                  <Area
                    type="monotone"
                    dataKey="pageViews"
                    stroke="hsl(220, 70%, 50%)"
                    fillOpacity={1}
                    fill="url(#pageViewsGradient)"
                    strokeWidth={2}
                    name="Page Views"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-80 flex items-center justify-center">
              <p className="text-muted-foreground">No trend data available for the selected period</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity size={20} />
              Recent Daily Activity
            </CardTitle>
            <CardDescription>Latest visitor activity summary</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.dailyStats?.slice(0, 7).map((day) => (
                <div key={day.date} className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {new Date(day.date).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <span>{day.visitors} visitors</span>
                    <span>{day.pageViews} views</span>
                  </div>
                </div>
              ))}
              {!analytics?.dailyStats?.length && (
                <p className="text-muted-foreground text-center py-4">No activity data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
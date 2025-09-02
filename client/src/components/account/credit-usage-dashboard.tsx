import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { TrendingUp, TrendingDown, Calendar, Search, User, Building } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format, parseISO, subDays, startOfDay } from 'date-fns';

interface DailyCreditUsage {
  date: string;
  credits: number;
}

interface CreditUsageRecord {
  id: string;
  actionType: string;
  creditsUsed: number;
  description: string;
  createdAt: string;
  company?: {
    name: string;
    domain: string;
  };
  contact?: {
    name: string;
    email: string;
  };
}

interface CreditTransaction {
  id: string;
  type: string;
  amount: number;
  balance: number;
  description: string;
  createdAt: string;
  expiresAt?: string;
}

interface UserCredits {
  credits: number;
  creditThreshold: number;
  subscriptionPlan: string;
}

export function CreditUsageDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('30d');

  // Fetch user credit info
  const { data: userCredits } = useQuery<UserCredits>({
    queryKey: ["/api/account/credits"],
  });

  // Fetch daily credit usage
  const { data: dailyUsage = [] } = useQuery<DailyCreditUsage[]>({
    queryKey: ["/api/account/credit-usage/daily", selectedPeriod],
  });

  // Fetch recent credit usage
  const { data: recentUsage = [] } = useQuery<CreditUsageRecord[]>({
    queryKey: ["/api/account/credit-usage/recent"],
  });

  // Fetch credit transactions
  const { data: transactions = [] } = useQuery<CreditTransaction[]>({
    queryKey: ["/api/account/credit-transactions"],
  });

  const currentCredits = userCredits?.credits || 0;
  const creditThreshold = userCredits?.creditThreshold || 20;
  const isLowCredits = currentCredits <= creditThreshold;

  // Calculate usage stats
  const totalUsageThisPeriod = dailyUsage.reduce((sum, day) => sum + day.credits, 0);
  const avgDailyUsage = dailyUsage.length > 0 ? totalUsageThisPeriod / dailyUsage.length : 0;
  
  // Get previous period for comparison
  const previousPeriod = dailyUsage.slice(0, Math.floor(dailyUsage.length / 2));
  const currentPeriod = dailyUsage.slice(Math.floor(dailyUsage.length / 2));
  const previousAvg = previousPeriod.length > 0 ? previousPeriod.reduce((sum, day) => sum + day.credits, 0) / previousPeriod.length : 0;
  const currentAvg = currentPeriod.length > 0 ? currentPeriod.reduce((sum, day) => sum + day.credits, 0) / currentPeriod.length : 0;
  const usageTrend = previousAvg > 0 ? ((currentAvg - previousAvg) / previousAvg) * 100 : 0;

  // Format chart data
  const chartData = dailyUsage.map(day => ({
    ...day,
    date: format(parseISO(day.date), 'MMM dd'),
  }));

  // Usage by action type
  const usageByType = recentUsage.reduce((acc, usage) => {
    acc[usage.actionType] = (acc[usage.actionType] || 0) + usage.creditsUsed;
    return acc;
  }, {} as Record<string, number>);

  const usageTypeData = Object.entries(usageByType).map(([type, credits]) => ({
    type: type === 'company_search' ? 'Company Search' : 'Individual Search',
    credits,
    cost: type === 'company_search' ? credits / 2 : credits, // Convert to searches
  }));

  return (
    <div className="space-y-6">
      {/* Credit Overview Alert */}
      {isLowCredits && (
        <Alert className="border-orange-200 bg-orange-50">
          <TrendingDown className="h-4 w-4" />
          <AlertDescription>
            <strong>Low Credit Warning:</strong> You currently have {currentCredits} credits left. 
            Consider upgrading your plan or purchasing additional credits to continue using the service.
          </AlertDescription>
        </Alert>
      )}

      {/* Current Credits Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">
                You currently have <span className="text-green-600" data-testid="text-current-credits">{currentCredits}</span> credits.
              </CardTitle>
              <CardDescription>
                Your current credit balance and usage overview
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Plan</div>
              <Badge variant="outline" className="capitalize">
                {userCredits?.subscriptionPlan || 'Free'}
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Usage Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Usage Chart */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Daily Credit Usage</CardTitle>
                <CardDescription>
                  Credit consumption over the selected period
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={selectedPeriod === '7d' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedPeriod('7d')}
                  data-testid="button-period-7d"
                >
                  7d
                </Button>
                <Button
                  variant={selectedPeriod === '30d' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedPeriod('30d')}
                  data-testid="button-period-30d"
                >
                  30d
                </Button>
                <Button
                  variant={selectedPeriod === '90d' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedPeriod('90d')}
                  data-testid="button-period-90d"
                >
                  90d
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="credits" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="flex items-center gap-4 mt-4 text-sm">
              <div className="flex items-center gap-2">
                {usageTrend > 0 ? (
                  <TrendingUp className="h-4 w-4 text-red-500" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-green-500" />
                )}
                <span className={usageTrend > 0 ? 'text-red-500' : 'text-green-500'}>
                  {Math.abs(usageTrend).toFixed(1)}% {usageTrend > 0 ? 'increase' : 'decrease'}
                </span>
              </div>
              <div className="text-muted-foreground">
                Avg: {avgDailyUsage.toFixed(1)} credits/day
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Usage by Type */}
        <Card>
          <CardHeader>
            <CardTitle>Usage by Search Type</CardTitle>
            <CardDescription>
              Breakdown of credits used by search type
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usageTypeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="type" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value, name) => [
                      `${value} ${name === 'credits' ? 'credits' : 'searches'}`,
                      name === 'credits' ? 'Credits Used' : 'Searches Made'
                    ]}
                  />
                  <Bar dataKey="credits" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Credit History</CardTitle>
          <CardDescription>
            Recent credit transactions and usage
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No credit transactions found
              </div>
            ) : (
              transactions.slice(0, 10).map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between py-3 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${
                      transaction.type === 'usage' 
                        ? 'bg-red-100 text-red-600' 
                        : 'bg-green-100 text-green-600'
                    }`}>
                      {transaction.type === 'usage' ? (
                        <TrendingDown className="h-4 w-4" />
                      ) : (
                        <TrendingUp className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium">{transaction.description}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(parseISO(transaction.createdAt), 'MMM dd, yyyy at h:mm a')}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-medium ${
                      transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.amount > 0 ? '+' : ''}{transaction.amount}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Balance: {transaction.balance}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {transactions.length > 10 && (
            <div className="text-center pt-4">
              <Button variant="outline" data-testid="button-view-all-transactions">
                View All Transactions
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Details */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Usage Details</CardTitle>
          <CardDescription>
            Detailed breakdown of your recent searches
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentUsage.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No recent usage found
              </div>
            ) : (
              recentUsage.slice(0, 10).map((usage) => (
                <div key={usage.id} className="flex items-center justify-between py-3 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-blue-100 text-blue-600">
                      {usage.actionType === 'company_search' ? (
                        <Building className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium">
                        {usage.actionType === 'company_search' ? 'Company Search' : 'Individual Search'}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {usage.description}
                      </div>
                      {usage.company && (
                        <div className="text-sm text-blue-600">
                          {usage.company.name} ({usage.company.domain})
                        </div>
                      )}
                      {usage.contact && (
                        <div className="text-sm text-green-600">
                          {usage.contact.name} ({usage.contact.email})
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground">
                        {format(parseISO(usage.createdAt), 'MMM dd, yyyy at h:mm a')}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="text-red-600 border-red-200">
                      -{usage.creditsUsed} credits
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>

          {recentUsage.length > 10 && (
            <div className="text-center pt-4">
              <Button variant="outline" data-testid="button-view-all-usage">
                View All Usage
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
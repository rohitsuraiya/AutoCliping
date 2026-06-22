import { useGetStats, useGetActivity } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Crown, Video, Activity, Clock, CheckCircle, XCircle } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

function StatCard({ title, value, icon: Icon, loading }: { title: string; value?: number; icon: any; loading: boolean }) {
  return (
    <Card className="p-6 flex flex-col gap-2">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-sm font-medium">{title}</span>
        <Icon className="w-4 h-4" />
      </div>
      {loading ? (
        <Skeleton className="h-8 w-24" />
      ) : (
        <div className="text-3xl font-bold">{value?.toLocaleString() ?? 0}</div>
      )}
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStats({ query: { refetchInterval: 30000 } });
  const { data: activity, isLoading: activityLoading } = useGetActivity();

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users" value={stats?.totalUsers} icon={Users} loading={statsLoading} />
        <StatCard title="Active Users" value={stats?.activeUsers} icon={Activity} loading={statsLoading} />
        <StatCard title="Total Clips" value={stats?.totalClips} icon={Video} loading={statsLoading} />
        <StatCard title="Premium Users" value={stats?.premiumUsers} icon={Crown} loading={statsLoading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="Pending Jobs" value={stats?.pendingJobs} icon={Clock} loading={statsLoading} />
        <StatCard title="Completed Jobs" value={stats?.completedJobs} icon={CheckCircle} loading={statsLoading} />
        <StatCard title="Failed Jobs" value={stats?.failedJobs} icon={XCircle} loading={statsLoading} />
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-medium mb-6 text-foreground">Activity (Last 14 Days)</h3>
        {activityLoading ? (
          <Skeleton className="w-full h-[300px]" />
        ) : activity && activity.length > 0 ? (
          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activity}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="var(--muted-foreground)" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(val) => {
                    const date = new Date(val);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '6px' }}
                  labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: '4px' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="jobs" name="Jobs" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="clips" name="Clips Generated" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
            No activity data available
          </div>
        )}
      </Card>
    </div>
  );
}

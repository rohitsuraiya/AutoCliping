import { useState } from "react";
import { useListJobs, ListJobsStatus } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ExternalLink } from "lucide-react";

export default function Jobs() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ListJobsStatus | "all">("all");
  
  const { data, isLoading } = useListJobs({ 
    page, 
    limit: 20, 
    status: status === "all" ? undefined : status as ListJobsStatus
  });

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'completed': return <Badge variant="default" className="bg-green-500/20 text-green-500 hover:bg-green-500/30 border-none">Completed</Badge>;
      case 'failed': return <Badge variant="destructive">Failed</Badge>;
      case 'processing': return <Badge variant="outline" className="text-primary border-primary">Processing</Badge>;
      case 'pending': return <Badge variant="secondary">Pending</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const truncateUrl = (url: string) => {
    if (url.length <= 40) return url;
    return url.substring(0, 20) + "..." + url.substring(url.length - 15);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Select value={status} onValueChange={(val) => setStatus(val as any)}>
          <SelectTrigger className="w-[180px] bg-card">
            <SelectValue placeholder="Filter Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="processing">Processing</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Video URL</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Style</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Clips</TableHead>
                <TableHead>Created At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : data?.jobs && data.jobs.length > 0 ? (
                data.jobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell>
                      <a href={job.videoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary transition-colors max-w-[300px]">
                        <span className="truncate">{truncateUrl(job.videoUrl)}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </TableCell>
                    <TableCell>{job.telegramUsername ? `@${job.telegramUsername}` : `User ${job.userId}`}</TableCell>
                    <TableCell className="capitalize text-muted-foreground">{job.style.replace('-', ' ')}</TableCell>
                    <TableCell>{getStatusBadge(job.status)}</TableCell>
                    <TableCell>{job.clipsGenerated}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{new Date(job.createdAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No jobs found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        
        {data && data.total > 0 && (
          <div className="p-4 flex items-center justify-between border-t border-border">
            <div className="text-sm text-muted-foreground">
              Showing {(data.page - 1) * data.limit + 1} to {Math.min(data.page * data.limit, data.total)} of {data.total} jobs
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setPage(p => p + 1)}
                disabled={page * data.limit >= data.total}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

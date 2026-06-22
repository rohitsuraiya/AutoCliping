import { useState } from "react";
import { useListUsers, useUpdateUserPremium, useUpdateUserBan, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Loader2, Crown, ShieldAlert } from "lucide-react";

export default function Users() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterPremium, setFilterPremium] = useState<string>("all");
  
  const { data, isLoading } = useListUsers({ 
    page, 
    limit: 20, 
    search: search || undefined,
    premium: filterPremium === "premium" ? true : filterPremium === "free" ? false : undefined
  });

  const premiumMutation = useUpdateUserPremium();
  const banMutation = useUpdateUserBan();

  const handleTogglePremium = (id: number, current: boolean) => {
    premiumMutation.mutate({ id, data: { isPremium: !current } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      }
    });
  };

  const handleToggleBan = (id: number, current: boolean) => {
    banMutation.mutate({ id, data: { isBanned: !current } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search users..." 
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={filterPremium} onValueChange={setFilterPremium}>
          <SelectTrigger className="w-[180px] bg-card">
            <SelectValue placeholder="Filter Premium" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Users</SelectItem>
            <SelectItem value="premium">Premium Only</SelectItem>
            <SelectItem value="free">Free Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <div className="rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>User</TableHead>
                <TableHead>Telegram ID</TableHead>
                <TableHead>Jobs</TableHead>
                <TableHead>Clips</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : data?.users && data.users.length > 0 ? (
                data.users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{user.username ? `@${user.username}` : user.firstName || 'Unknown'}</span>
                        <span className="text-xs text-muted-foreground">Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{user.telegramId}</TableCell>
                    <TableCell>{user.jobsCount}</TableCell>
                    <TableCell>{user.clipsCreated}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {user.isPremium && (
                          <Badge variant="default" className="bg-primary/20 text-primary hover:bg-primary/30 border-none flex items-center gap-1">
                            <Crown className="w-3 h-3" /> Premium
                          </Badge>
                        )}
                        {user.isBanned && (
                          <Badge variant="destructive" className="flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" /> Banned
                          </Badge>
                        )}
                        {!user.isPremium && !user.isBanned && (
                          <span className="text-xs text-muted-foreground">Free Tier</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleTogglePremium(user.id, user.isPremium)}
                          disabled={premiumMutation.isPending}
                        >
                          {user.isPremium ? "Revoke Premium" : "Grant Premium"}
                        </Button>
                        <Button 
                          variant={user.isBanned ? "outline" : "destructive"} 
                          size="sm"
                          onClick={() => handleToggleBan(user.id, user.isBanned)}
                          disabled={banMutation.isPending}
                        >
                          {user.isBanned ? "Unban" : "Ban"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No users found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        
        {data && data.total > 0 && (
          <div className="p-4 flex items-center justify-between border-t border-border">
            <div className="text-sm text-muted-foreground">
              Showing {(data.page - 1) * data.limit + 1} to {Math.min(data.page * data.limit, data.total)} of {data.total} users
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

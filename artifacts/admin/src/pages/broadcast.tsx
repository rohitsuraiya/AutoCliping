import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSendBroadcast } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Send, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

const formSchema = z.object({
  message: z.string().min(10, "Message must be at least 10 characters long").max(4000, "Message is too long"),
  premiumOnly: z.boolean().default(false),
});

export default function Broadcast() {
  const [result, setResult] = useState<{ sent: number; failed: number; total: number } | null>(null);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      premiumOnly: false,
    },
  });

  const sendMutation = useSendBroadcast();

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    setResult(null);
    sendMutation.mutate({ data: values }, {
      onSuccess: (res) => {
        setResult(res);
        form.reset();
      }
    });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Broadcast Message</CardTitle>
          <CardDescription>Send a message directly to users through the Telegram bot.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Message Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter the broadcast message here..." 
                        className="min-h-[150px] resize-y bg-background font-mono text-sm" 
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Telegram formatting (HTML or Markdown) is supported. Be careful with large broadcasts.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="premiumOnly"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Premium Users Only</FormLabel>
                      <FormDescription>
                        Target only users who have an active premium subscription.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={sendMutation.isPending} className="w-full">
                {sendMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending Broadcast...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Broadcast
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {result && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-primary flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5" />
              Broadcast Complete
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 rounded-md bg-background border border-border flex flex-col items-center justify-center">
                <span className="text-3xl font-bold">{result.total}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Total Target</span>
              </div>
              <div className="p-4 rounded-md bg-green-500/10 border border-green-500/20 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-green-500">{result.sent}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Successfully Sent</span>
              </div>
              <div className="p-4 rounded-md bg-destructive/10 border border-destructive/20 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-destructive">{result.failed}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Failed
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

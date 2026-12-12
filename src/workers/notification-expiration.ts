import { notifyExpiredInvitations } from "../lib/db/notification-jobs";

export default {
  async scheduled(controller, env, _context) {
    const notificationCount = await notifyExpiredInvitations(env.DB);
    console.info(
      JSON.stringify({
        event: "notification_expiration.completed",
        cron: controller.cron,
        scheduledTime: new Date(controller.scheduledTime).toISOString(),
        notificationCount,
      }),
    );
  },
} satisfies ExportedHandler<Pick<CloudflareEnv, "DB">>;

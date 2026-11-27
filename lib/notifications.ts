import { Prisma, type NotificationType } from "@prisma/client";
import { prisma } from "@/lib/db";

export type NotificationDetails = {
  type: NotificationType;
  title: string;
  message: string;
  data?: Prisma.InputJsonValue;
};

export type NotificationAudience = "CUSTOMER" | "VENDOR" | "BOTH";

type NotificationClient = Prisma.TransactionClient;

export async function notifyUser(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  data?: Prisma.InputJsonValue,
  client: NotificationClient = prisma,
): Promise<void> {
  await client.notification.create({
    data: {
      userId,
      type,
      title,
      message,
      ...(data === undefined ? {} : { metadata: data }),
    },
  });
}

export async function notifyOrderParties(
  orderId: string,
  details: NotificationDetails,
  audience: NotificationAudience = "BOTH",
  client: NotificationClient = prisma,
): Promise<void> {
  const order = await client.order.findUnique({
    where: { id: orderId },
    select: { customerId: true, vendorId: true },
  });

  if (!order) return;

  const userIds =
    audience === "BOTH"
      ? [order.customerId, order.vendorId]
      : audience === "CUSTOMER"
        ? [order.customerId]
        : [order.vendorId];

  for (const userId of new Set(userIds)) {
    await notifyUser(
      userId,
      details.type,
      details.title,
      details.message,
      details.data,
      client,
    );
  }
}

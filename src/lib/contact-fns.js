import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ContactInput = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120).or(z.literal("")),
  phone: z.string().trim().max(20).or(z.literal("")),
  subject: z.enum(["general", "sales", "support", "billing", "partnership"]).default("general"),
  message: z.string().trim().min(10).max(2000),
});

// نموذج عام: يتحقق من المدخلات ويحفظ الرسالة للإدارة فقط.
export const submitContactMessage = createServerFn({ method: "POST" })
  .validator(ContactInput)
  .handler(async ({ data, context }) => {
    if (!data.email && !data.phone) {
      throw Object.assign(new Error("أضف بريداً إلكترونياً أو رقم هاتف للرد عليك"), { status: 422 });
    }
    const record = await context.getBase44().asServiceRole.entities.ContactMessage.create({
      ...data,
      status: "new",
      source: "contact_page",
    });
    return { ok: true, id: record.id };
  });
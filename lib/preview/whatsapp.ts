import type { WaConversation, WaMessage, WaTemplate } from "@/lib/domain/types";
import { isoAt } from "@/lib/utils";

export function previewWhatsAppConversations(now: Date = new Date()): WaConversation[] {
  return [
    {
      id: "wa_c_01",
      contactName: "Ritika Sharma",
      phone: "+91 98200 41122",
      status: "open",
      unread: 2,
      lastMessageAt: isoAt(0, 11, 42, now),
      lastMessagePreview: "Can we move the onboarding call to Thursday?",
      assignedTo: "Zoya Khan",
      tags: ["onboarding", "priority"],
    },
    {
      id: "wa_c_02",
      contactName: "Nimbus Logistics",
      phone: "+91 98111 27230",
      status: "pending",
      unread: 0,
      lastMessageAt: isoAt(0, 10, 15, now),
      lastMessagePreview: "Template: delivery_update — sent",
      assignedTo: "Ritu Agarwal",
      tags: ["fleet", "template"],
    },
    {
      id: "wa_c_03",
      contactName: "Karthik Ranganathan",
      phone: "+91 90040 55871",
      status: "open",
      unread: 1,
      lastMessageAt: isoAt(1, 17, 5, now),
      lastMessagePreview: "Payment receipt received, thank you.",
      assignedTo: null,
      tags: ["billing"],
    },
    {
      id: "wa_c_04",
      contactName: "Anjali Deshmukh",
      phone: "+91 99230 11048",
      status: "resolved",
      unread: 0,
      lastMessageAt: isoAt(2, 14, 30, now),
      lastMessagePreview: "Issue resolved. Closing the thread.",
      assignedTo: "Farhan Qureshi",
      tags: ["support"],
    },
    {
      id: "wa_c_05",
      contactName: "Suresh Pillai",
      phone: "+91 98450 77319",
      status: "open",
      unread: 3,
      lastMessageAt: isoAt(0, 9, 20, now),
      lastMessagePreview: "Is the annual maintenance plan available for 3 sites?",
      assignedTo: "Sameer Kulkarni",
      tags: ["sales", "priority"],
    },
    {
      id: "wa_c_06",
      contactName: "Meghna Traders",
      phone: "+91 93760 60284",
      status: "pending",
      unread: 0,
      lastMessageAt: isoAt(3, 16, 12, now),
      lastMessagePreview: "Awaiting GST details from customer.",
      assignedTo: "Tanvi Shah",
      tags: ["documentation"],
    },
  ];
}

export function previewWhatsAppMessages(now: Date = new Date()): WaMessage[] {
  const base: WaMessage[] = [
    { id: "wa_m_01", conversationId: "wa_c_01", direction: "inbound", body: "Hi team, we're ready to start the rollout next week.", status: "read", timestamp: isoAt(1, 10, 2, now) },
    { id: "wa_m_02", conversationId: "wa_c_01", direction: "outbound", body: "Great news! I'll share the onboarding checklist today.", status: "read", timestamp: isoAt(1, 10, 9, now) },
    { id: "wa_m_03", conversationId: "wa_c_01", direction: "inbound", body: "Can we move the onboarding call to Thursday?", status: "delivered", timestamp: isoAt(0, 11, 42, now) },
    { id: "wa_m_04", conversationId: "wa_c_02", direction: "outbound", body: "Update: dispatch is scheduled for tomorrow morning.", status: "delivered", timestamp: isoAt(0, 10, 15, now), templateName: "delivery_update" },
    { id: "wa_m_05", conversationId: "wa_c_02", direction: "inbound", body: "Noted, thank you.", status: "read", timestamp: isoAt(0, 10, 21, now) },
    { id: "wa_m_06", conversationId: "wa_c_03", direction: "outbound", body: "Your invoice GR-2291 has been raised. Payment link: (link omitted)", status: "read", timestamp: isoAt(1, 16, 48, now), templateName: "invoice_raised" },
    { id: "wa_m_07", conversationId: "wa_c_03", direction: "inbound", body: "Payment receipt received, thank you.", status: "delivered", timestamp: isoAt(1, 17, 5, now) },
    { id: "wa_m_08", conversationId: "wa_c_04", direction: "inbound", body: "The dashboard login is failing for our ops lead.", status: "read", timestamp: isoAt(2, 13, 50, now) },
    { id: "wa_m_09", conversationId: "wa_c_04", direction: "outbound", body: "We've reset the access and confirmed sign-in works.", status: "read", timestamp: isoAt(2, 14, 22, now) },
    { id: "wa_m_10", conversationId: "wa_c_04", direction: "outbound", body: "Issue resolved. Closing the thread.", status: "read", timestamp: isoAt(2, 14, 30, now) },
    { id: "wa_m_11", conversationId: "wa_c_05", direction: "inbound", body: "Is the annual maintenance plan available for 3 sites?", status: "delivered", timestamp: isoAt(0, 9, 20, now) },
    { id: "wa_m_12", conversationId: "wa_c_06", direction: "outbound", body: "Could you share your GST number to proceed with the quotation?", status: "failed", timestamp: isoAt(3, 16, 12, now), templateName: "document_request" },
  ];
  return base;
}

export function previewWhatsAppTemplates(): WaTemplate[] {
  return [
    { id: "wa_t_01", name: "onboarding_checklist", category: "utility", language: "en", status: "approved", body: "Hi {{1}}, welcome to GritGrid. Your onboarding checklist is ready. Your kickoff call is on {{2}}.", variables: ["Contact name", "Call date"] },
    { id: "wa_t_02", name: "delivery_update", category: "utility", language: "en", status: "approved", body: "Update on {{1}}: {{2}} is scheduled for {{3}}.", variables: ["Order ID", "Stage", "Date"] },
    { id: "wa_t_03", name: "invoice_raised", category: "utility", language: "en", status: "approved", body: "Invoice {{1}} for {{2}} has been raised. Amount due: {{3}}.", variables: ["Invoice no.", "Period", "Amount"] },
    { id: "wa_t_04", name: "document_request", category: "utility", language: "en", status: "paused", body: "Hi {{1}}, please share your {{2}} so we can proceed.", variables: ["Contact name", "Document"] },
    { id: "wa_t_05", name: "appointment_reminder", category: "utility", language: "en", status: "pending", body: "Reminder: your appointment with {{1}} is on {{2}} at {{3}}.", variables: ["Advisor", "Date", "Time"] },
  ];
}

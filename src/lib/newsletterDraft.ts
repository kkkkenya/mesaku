/** The unsent newsletter, kept in this browser so closing the tab loses nothing. */
export type NewsletterDraft = {
  campaignName: string;
  subject: string;
  previewText: string;
  body: string;
  imageUrl: string;
};

const KEY = "mesa_newsletter_draft";
const EMPTY: NewsletterDraft = { campaignName: "", subject: "", previewText: "", body: "", imageUrl: "" };

export function loadNewsletterDraft(): NewsletterDraft {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}

export function saveNewsletterDraft(draft: NewsletterDraft) {
  try {
    if (Object.values(draft).some(Boolean)) localStorage.setItem(KEY, JSON.stringify(draft));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is full or blocked: the form still works, it just isn't remembered.
  }
}

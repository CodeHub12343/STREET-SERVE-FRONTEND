'use client';

/**
 * The share sheet a participant sees after joining a promotion.
 *
 * Every button records "Shared (unverified)" and opens the platform's own share surface with the
 * disclosure ("#ad … Paid partner") already at the start of the text. None of these channels tells
 * us whether anything was posted, so nothing here claims it was. Instagram and TikTok have no web
 * share-to-feed: for those we copy the text and say so plainly.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { Copy, Facebook, MessageCircle, MessageSquare, Share2, Instagram, Music2, AtSign } from 'lucide-react';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { paint } from '@/features/marketing/landing/palette';
import { PLATFORM_LABEL, STAGE_HELP, STAGE_LABELS } from '../content';
import { useRecordShareIntent, type JoinResult, type SharePlatform } from '../sharing.api';

const ICON: Record<SharePlatform, JSX.Element> = {
  copy: <Copy size={18} aria-hidden />,
  sms: <MessageSquare size={18} aria-hidden />,
  whatsapp: <MessageCircle size={18} aria-hidden />,
  facebook: <Facebook size={18} aria-hidden />,
  x: <AtSign size={18} aria-hidden />,
  instagram_story: <Instagram size={18} aria-hidden />,
  tiktok: <Music2 size={18} aria-hidden />,
  native: <Share2 size={18} aria-hidden />,
};

/** Where each button sends the person. `null` = copy the text (no web share target exists). */
function targetUrl(platform: SharePlatform, text: string, url: string): string | null {
  const t = encodeURIComponent(text);
  const u = encodeURIComponent(url);
  switch (platform) {
    case 'sms':
      return `sms:?&body=${t}`;
    case 'whatsapp':
      return `https://wa.me/?text=${t}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case 'x':
      return `https://x.com/intent/post?text=${t}`;
    default:
      return null;
  }
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function ShareSheet({ link }: { link: JoinResult }) {
  const { show } = useToast();
  const intent = useRecordShareIntent();
  const [last, setLast] = useState<SharePlatform | null>(null);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const platforms = link.allowedPlatforms.filter((p) => p !== 'native' || canNativeShare);

  async function share(platform: SharePlatform) {
    intent.mutate({ code: link.code, platform });
    setLast(platform);
    if (platform === 'native') {
      try {
        await navigator.share({ text: link.shareText });
      } catch {
        /* the person closed the sheet — still only intent */
      }
      return;
    }
    const target = targetUrl(platform, link.shareText, link.url);
    if (target) {
      window.open(target, '_blank', 'noopener,noreferrer');
      return;
    }
    const copied = await copy(link.shareText);
    if (platform === 'instagram_story' || platform === 'tiktok') {
      show(
        copied
          ? `Text copied. ${PLATFORM_LABEL[platform]} can’t be posted to from a web page, so paste it there yourself.`
          : 'Couldn’t copy. Select the text above and copy it.',
        copied ? 'success' : 'danger',
      );
    } else {
      show(copied ? 'Link and text copied.' : 'Couldn’t copy. Select the text above and copy it.', copied ? 'success' : 'danger');
    }
  }

  return (
    <Root aria-label="Share your link">
      <Preview>
        <PreviewLabel>Your post (keep the #ad at the start)</PreviewLabel>
        <PreviewText data-testid="share-text">{link.shareText}</PreviewText>
      </Preview>
      <Grid>
        {platforms.map((p) => (
          <Button key={p} variant="secondary" onClick={() => void share(p)}>
            {ICON[p]}
            <span>{PLATFORM_LABEL[p]}</span>
          </Button>
        ))}
      </Grid>
      {last ? (
        <Note role="status">
          <strong>{STAGE_LABELS.intent}.</strong> {STAGE_HELP.intent}
        </Note>
      ) : null}
    </Root>
  );
}

const Root = styled.section`
  display: grid;
  gap: 18px;
`;
/** The post as it will arrive: a sent message. */
const Preview = styled.div`
  display: grid;
  gap: 8px;
`;
const PreviewLabel = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const PreviewText = styled.p`
  padding: 14px 16px;
  border-radius: 22px 22px 6px 22px;
  background: ${paint.blue};
  color: ${paint.white};
  font-size: 16px;
  line-height: 1.45;
  overflow-wrap: anywhere;
`;
const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  button {
    min-height: 56px;
    justify-content: flex-start;
    gap: 10px;
    font-size: 15px;
    text-align: left;
  }
`;
const Note = styled.p`
  font-size: 14px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.textSecondary};
`;

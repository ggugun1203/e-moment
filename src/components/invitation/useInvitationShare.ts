import { useEffect, useMemo, useState } from 'react';
import {
  buildInvitationUrl,
  buildWhatsAppShareUrl,
  generateQrDataUrl,
} from '../../services/apiClient';

export function useInvitationShare(
  slug: string | undefined,
  coupleTitle: string,
  guestName?: string
) {
  const safeSlug = slug || 'undangan';
  const invitationUrl = useMemo(
    () => buildInvitationUrl(safeSlug, guestName),
    [safeSlug, guestName]
  );

  const waShareUrl = useMemo(
    () =>
      buildWhatsAppShareUrl({
        guestName: guestName?.trim() || undefined,
        coupleTitle,
        invitationUrl,
      }),
    [guestName, coupleTitle, invitationUrl]
  );

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    generateQrDataUrl(invitationUrl)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [invitationUrl]);

  const copyInviteLink = () => {
    navigator.clipboard?.writeText(invitationUrl).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return {
    invitationUrl,
    waShareUrl,
    qrDataUrl,
    copiedLink,
    copyInviteLink,
  };
}

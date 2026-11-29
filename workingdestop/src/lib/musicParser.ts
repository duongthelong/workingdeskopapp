import type { MusicPlatform } from '../types/desk';

export type ParsedMusicResult =
  | {
      valid: true;
      platform: MusicPlatform;
      embedUrl: string;
      suggestedTitle: string;
    }
  | {
      valid: false;
      error: string;
    };

export function parseMusicUrl(rawUrl: string): ParsedMusicResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Vui lòng dán đường link YouTube hoặc Spotify.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return { valid: false, error: 'Đường link chưa đúng định dạng URL.' };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube formats: youtube.com/watch?v=..., youtu.be/..., youtube.com/live/..., youtube.com/playlist?list=...
  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtu.be'
  ) {
    const listId = parsed.searchParams.get('list');
    let videoId = parsed.searchParams.get('v');

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || null;
    } else if (parsed.pathname.startsWith('/live/')) {
      videoId = parsed.pathname.split('/')[2] || null;
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] || null;
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] || null;
    }

    if (listId && !videoId) {
      return {
        valid: true,
        platform: 'youtube',
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}`,
        suggestedTitle: 'Danh sách phát YouTube',
      };
    }

    if (videoId) {
      const playlistParam = listId ? `?list=${encodeURIComponent(listId)}` : '';
      return {
        valid: true,
        platform: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}${playlistParam}`,
        suggestedTitle: 'Nhạc thư giãn YouTube',
      };
    }

    return {
      valid: false,
      error: 'Không tìm thấy mã video hoặc danh sách phát YouTube hợp lệ.',
    };
  }

  // Spotify formats: open.spotify.com/track/ID, /playlist/ID, /album/ID, /episode/ID, /show/ID
  if (host === 'open.spotify.com') {
    const segments = parsed.pathname.split('/').filter(Boolean);
    // Optional locale prefix like /intl-vi/track/...
    const cleanSegments =
      segments[0]?.startsWith('intl-') ? segments.slice(1) : segments;
    const type = cleanSegments[0];
    const id = cleanSegments[1];

    const allowedTypes = new Set(['track', 'playlist', 'album', 'episode', 'show']);
    if (type && id && allowedTypes.has(type)) {
      return {
        valid: true,
        platform: 'spotify',
        embedUrl: `https://open.spotify.com/embed/${type}/${encodeURIComponent(id)}?utm_source=generator&theme=0`,
        suggestedTitle:
          type === 'playlist'
            ? 'Playlist Spotify'
            : type === 'album'
              ? 'Album Spotify'
              : 'Bản nhạc Spotify',
      };
    }

    return {
      valid: false,
      error: 'Hỗ trợ link Spotify dạng track, playlist, album hoặc podcast.',
    };
  }

  return {
    valid: false,
    error: 'Chỉ hỗ trợ đường link từ YouTube (youtube.com / youtu.be) hoặc Spotify (open.spotify.com).',
  };
}

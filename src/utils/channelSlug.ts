import { cleanChannelName, toChannelSlug as slugify } from '@/lib/m3u';

/**
 * Slug for a channel name. Quality labels such as "(1080p)" and "[Geo-blocked]"
 * are removed first so URLs stay stable when the playlist changes them.
 * e.g. "Tolo TV (720p)" → "tolo-tv"
 */
export const toChannelSlug = (name: string): string => slugify(cleanChannelName(name).name);

export { findChannel } from '@/lib/m3u';

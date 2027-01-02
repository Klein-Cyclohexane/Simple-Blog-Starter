import { settings, loadPosts, postPath } from './content.mjs';
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const config = settings();
export const posts = loadPosts(config).map(post => ({ ...post, url: base + postPath(post) }));
export const lyrics = config.navigation.includes('Lyrics');
export const gallery = config.navigation.includes('Gallery');

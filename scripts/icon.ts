// Renders public/favicon.svg to public/apple-touch-icon.png, the icon iOS
// shows for a saved page. iOS rounds the corners itself and fills what is
// transparent with black, so the tile's own corners are filled with its red.
// The image is kept in git, so run this only after changing the favicon.

import { resolve } from 'node:path';
import sharp from 'sharp';

const out = resolve('public/apple-touch-icon.png');
await sharp(resolve('public/favicon.svg'), { density: 300 })
	.resize(180, 180)
	.flatten({ background: '#E0442E' })
	.png()
	.toFile(out);
console.log(`wrote ${out}`);

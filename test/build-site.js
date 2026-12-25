// Bouwt de site één keer voordat de tests draaien: de servertests lezen dist/.
import { build } from 'vite';

export default async function setup() {
  await build({ logLevel: 'error' });
}

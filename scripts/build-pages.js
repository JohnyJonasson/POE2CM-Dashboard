const fs = require('node:fs/promises');
const path = require('node:path');
const {getMarket} = require('../server');

async function main() {
  const root = path.join(__dirname, '..');
  const output = path.join(root, 'dist');
  const market = await getMarket(null, true);
  if (!market.rows.length) throw new Error('No market rows to publish');
  await fs.mkdir(output, {recursive:true});
  for (const file of await fs.readdir(path.join(root, 'public'))) {
    await fs.copyFile(path.join(root, 'public', file), path.join(output, file));
  }
  const index = path.join(output, 'index.html');
  const html = (await fs.readFile(index, 'utf8'))
    .replace('<html ', '<html data-static-site="true" ')
    .replace(/(href|src)="\//g, '$1="./');
  await fs.writeFile(index, html);
  const data = path.join(output, 'data');
  await fs.mkdir(data, {recursive:true});
  await fs.writeFile(path.join(data, 'leagues.json'), JSON.stringify([{name:market.league,current:true}]));
  await fs.writeFile(path.join(data, market.league+'.json'), JSON.stringify(market));
  console.log(`Published ${market.rows.length} rows for ${market.league} at ${market.marketEpoch}`);
}

main().catch(error => { console.error(error); process.exitCode = 1; });

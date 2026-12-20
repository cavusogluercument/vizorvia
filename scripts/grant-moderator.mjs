// Local operator tool. Never expose this as a public HTTP endpoint.
import {createDatabase} from '../src/database.mjs';
import {resolve} from 'node:path';
const handle=process.argv[2];if(!handle||!/^[a-z0-9_.]{3,24}$/i.test(handle)){console.error('Usage: node scripts/grant-moderator.mjs <existing-username>');process.exit(1)}
const store=createDatabase(process.env.VIZORVIA_DB||resolve('data','vizorvia.sqlite'));
try{const u=store.grantModerator(handle);console.log('Moderator granted to @'+u.handle+' ('+u.id+')')}catch(e){console.error(e.message);process.exitCode=1}finally{store.close()}

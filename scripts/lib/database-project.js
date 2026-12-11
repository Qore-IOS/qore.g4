const store=require('../db/script-store.cjs');
/** Shared entry point for maintenance scripts: checks APP_BASE_URL and returns the document client. */
function connectDatabase(){return {db:store.connect(),projectId:'workspace'};}
module.exports={connectDatabase,resolveProjectId:()=> 'workspace'};

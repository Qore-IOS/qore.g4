/** Job declarations consumed by the PostgreSQL outbox worker and Vercel Cron. */
export type Job={kind:'create'|'update'|'write'|'delete'|'schedule'|'call';path?:string;schedule?:string;timeZone?:string;handler:(...args:any[])=>Promise<any>};
export type JobContext={params:Record<string,string>;eventId:string;timestamp:Date};
export const logger=console;
export class HttpsError extends Error {constructor(public code:string,message:string){super(message);}}
/** Runs once for each outbox event that creates a document matching `path` (e.g. `orders/{orderId}`). */
export function onDocumentCreated(path:string,handler:(snapshot:any,context:JobContext)=>Promise<unknown>):Job{return {kind:'create',path,handler};}
/** Runs once for each outbox event that changes an existing document; receives `{before, after}`. */
export function onDocumentUpdated(path:string,handler:(change:any,context:JobContext)=>Promise<unknown>):Job{return {kind:'update',path,handler};}
/** Runs for every create, update or delete of a matching document; receives `{data:{before,after},params}`. */
export function onDocumentWritten(options:any,handler:any):Job{return {kind:'write',path:typeof options==='string'?options:options.document,handler:async(change:any,context:any)=>handler({data:change,params:context.params})};}
export function onSchedule(options:any,handler:any):Job{return {kind:'schedule',schedule:options.schedule,timeZone:options.timeZone||'UTC',handler};}
export function onCall(_options:any,handler:any):Job{return {kind:'call',handler};}

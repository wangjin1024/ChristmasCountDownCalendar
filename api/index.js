// Vercel 入口：所有 /api/* 请求都到这里，页面由 public/ 直接提供。
// x-real-ip 由 Vercel 填写，访客改不了。
const{handler}=require('../server.js'),{blob}=require('../store.js');
let h;module.exports=(req,res)=>(h||=handler({store:blob(),ip:req=>req.headers['x-real-ip']}))(req,res);

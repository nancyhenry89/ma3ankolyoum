System.register(["./index-legacy-DiNZaI6e.js"],function(e,t){"use strict";var n,r,s,o,i;return{setters:[e=>{n=e.c7,r=e.c8,s=e.c9,o=e.ca,i=e.cb}],execute:function(){
/*!
             * (C) Ionic http://ionicframework.com - MIT License
             */
e("startStatusTap",()=>{const e=window;e.addEventListener("statusTap",()=>{n(()=>{const t=e.innerWidth,n=e.innerHeight,c=document.elementFromPoint(t/2,n/2);if(!c)return;const a=r(c);a&&new Promise(e=>s(a,e)).then(()=>{o(async()=>{a.style.setProperty("--overflow","hidden"),await i(a,300),a.style.removeProperty("--overflow")})})})})})}}});

System.register(["./index-legacy-D9mvL5aN.js"],function(e,t){"use strict";var n,r,s,o,i;return{setters:[e=>{n=e.c3,r=e.c4,s=e.c5,o=e.c6,i=e.c7}],execute:function(){
/*!
             * (C) Ionic http://ionicframework.com - MIT License
             */
e("startStatusTap",()=>{const e=window;e.addEventListener("statusTap",()=>{n(()=>{const t=e.innerWidth,n=e.innerHeight,c=document.elementFromPoint(t/2,n/2);if(!c)return;const a=r(c);a&&new Promise(e=>s(a,e)).then(()=>{o(async()=>{a.style.setProperty("--overflow","hidden"),await i(a,300),a.style.removeProperty("--overflow")})})})})})}}});

import{c as Ra,r as j,u as qr,k as Xr,l as Kr,j as o,L as Oe}from"./index-70FncVSW.js";import{L as Fe,_ as he,r as Qr,q as Jt,$ as Zr,y as qt,x as Xt,H as Kt,t as lt,d as Qt,z as en,P as tn,l as an,a as rn}from"./index-BloFN0Hs.js";import{S as Ze}from"./sweetalert2.esm.all-O8mKH-HY.js";import{B as nn}from"./bot-BXjNIPFG.js";import{S as sn}from"./sparkles-CG3F7xJU.js";import"./iconBase-51SGwUK1.js";import"./createLucideIcon-DuHhO7DJ.js";function ft(e,t){(t==null||t>e.length)&&(t=e.length);for(var a=0,r=Array(t);a<t;a++)r[a]=e[a];return r}function on(e){if(Array.isArray(e))return e}function ln(e){if(Array.isArray(e))return ft(e)}function fn(e,t){if(!(e instanceof t))throw new TypeError("Cannot call a class as a function")}function cn(e,t){for(var a=0;a<t.length;a++){var r=t[a];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(e,La(r.key),r)}}function un(e,t,a){return t&&cn(e.prototype,t),Object.defineProperty(e,"prototype",{writable:!1}),e}function Re(e,t){var a=typeof Symbol<"u"&&e[Symbol.iterator]||e["@@iterator"];if(!a){if(Array.isArray(e)||(a=At(e))||t){a&&(e=a);var r=0,n=function(){};return{s:n,n:function(){return r>=e.length?{done:!0}:{done:!1,value:e[r++]}},e:function(c){throw c},f:n}}throw new TypeError(`Invalid attempt to iterate non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}var i,s=!0,l=!1;return{s:function(){a=a.call(e)},n:function(){var c=a.next();return s=c.done,c},e:function(c){l=!0,i=c},f:function(){try{s||a.return==null||a.return()}finally{if(l)throw i}}}}function x(e,t,a){return(t=La(t))in e?Object.defineProperty(e,t,{value:a,enumerable:!0,configurable:!0,writable:!0}):e[t]=a,e}function dn(e){if(typeof Symbol<"u"&&e[Symbol.iterator]!=null||e["@@iterator"]!=null)return Array.from(e)}function mn(e,t){var a=e==null?null:typeof Symbol<"u"&&e[Symbol.iterator]||e["@@iterator"];if(a!=null){var r,n,i,s,l=[],c=!0,h=!1;try{if(i=(a=a.call(e)).next,t===0){if(Object(a)!==a)return;c=!1}else for(;!(c=(r=i.call(a)).done)&&(l.push(r.value),l.length!==t);c=!0);}catch(f){h=!0,n=f}finally{try{if(!c&&a.return!=null&&(s=a.return(),Object(s)!==s))return}finally{if(h)throw n}}return l}}function hn(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function pn(){throw new TypeError(`Invalid attempt to spread non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function Zt(e,t){var a=Object.keys(e);if(Object.getOwnPropertySymbols){var r=Object.getOwnPropertySymbols(e);t&&(r=r.filter(function(n){return Object.getOwnPropertyDescriptor(e,n).enumerable})),a.push.apply(a,r)}return a}function m(e){for(var t=1;t<arguments.length;t++){var a=arguments[t]!=null?arguments[t]:{};t%2?Zt(Object(a),!0).forEach(function(r){x(e,r,a[r])}):Object.getOwnPropertyDescriptors?Object.defineProperties(e,Object.getOwnPropertyDescriptors(a)):Zt(Object(a)).forEach(function(r){Object.defineProperty(e,r,Object.getOwnPropertyDescriptor(a,r))})}return e}function Be(e,t){return on(e)||mn(e,t)||At(e,t)||hn()}function L(e){return ln(e)||dn(e)||At(e)||pn()}function gn(e,t){if(typeof e!="object"||!e)return e;var a=e[Symbol.toPrimitive];if(a!==void 0){var r=a.call(e,t);if(typeof r!="object")return r;throw new TypeError("@@toPrimitive must return a primitive value.")}return(t==="string"?String:Number)(e)}function La(e){var t=gn(e,"string");return typeof t=="symbol"?t:t+""}function ze(e){"@babel/helpers - typeof";return ze=typeof Symbol=="function"&&typeof Symbol.iterator=="symbol"?function(t){return typeof t}:function(t){return t&&typeof Symbol=="function"&&t.constructor===Symbol&&t!==Symbol.prototype?"symbol":typeof t},ze(e)}function At(e,t){if(e){if(typeof e=="string")return ft(e,t);var a={}.toString.call(e).slice(8,-1);return a==="Object"&&e.constructor&&(a=e.constructor.name),a==="Map"||a==="Set"?Array.from(e):a==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(a)?ft(e,t):void 0}}var ea=function(){},It={},Da={},Ma=null,za={mark:ea,measure:ea};try{typeof window<"u"&&(It=window),typeof document<"u"&&(Da=document),typeof MutationObserver<"u"&&(Ma=MutationObserver),typeof performance<"u"&&(za=performance)}catch{}var vn=It.navigator||{},ta=vn.userAgent,aa=ta===void 0?"":ta,G=It,E=Da,ra=Ma,Te=za;G.document;var V=!!E.documentElement&&!!E.head&&typeof E.addEventListener=="function"&&typeof E.createElement=="function",Wa=~aa.indexOf("MSIE")||~aa.indexOf("Trident/"),et,bn=/fa(k|kd|s|r|l|t|d|dr|dl|dt|b|slr|slpr|wsb|tl|ns|nds|es|jr|jfr|jdr|usb|ufsb|udsb|cr|ss|sr|sl|st|sds|sdr|sdl|sdt)?[\-\ ]/,yn=/Font ?Awesome ?([567 ]*)(Solid|Regular|Light|Thin|Duotone|Brands|Free|Pro|Sharp Duotone|Sharp|Kit|Notdog Duo|Notdog|Chisel|Etch|Thumbprint|Jelly Fill|Jelly Duo|Jelly|Utility|Utility Fill|Utility Duo|Slab Press|Slab|Whiteboard)?.*/i,Ua={classic:{fa:"solid",fas:"solid","fa-solid":"solid",far:"regular","fa-regular":"regular",fal:"light","fa-light":"light",fat:"thin","fa-thin":"thin",fab:"brands","fa-brands":"brands"},duotone:{fa:"solid",fad:"solid","fa-solid":"solid","fa-duotone":"solid",fadr:"regular","fa-regular":"regular",fadl:"light","fa-light":"light",fadt:"thin","fa-thin":"thin"},sharp:{fa:"solid",fass:"solid","fa-solid":"solid",fasr:"regular","fa-regular":"regular",fasl:"light","fa-light":"light",fast:"thin","fa-thin":"thin"},"sharp-duotone":{fa:"solid",fasds:"solid","fa-solid":"solid",fasdr:"regular","fa-regular":"regular",fasdl:"light","fa-light":"light",fasdt:"thin","fa-thin":"thin"},slab:{"fa-regular":"regular",faslr:"regular"},"slab-press":{"fa-regular":"regular",faslpr:"regular"},thumbprint:{"fa-light":"light",fatl:"light"},whiteboard:{"fa-semibold":"semibold",fawsb:"semibold"},notdog:{"fa-solid":"solid",fans:"solid"},"notdog-duo":{"fa-solid":"solid",fands:"solid"},etch:{"fa-solid":"solid",faes:"solid"},jelly:{"fa-regular":"regular",fajr:"regular"},"jelly-fill":{"fa-regular":"regular",fajfr:"regular"},"jelly-duo":{"fa-regular":"regular",fajdr:"regular"},chisel:{"fa-regular":"regular",facr:"regular"},utility:{"fa-semibold":"semibold",fausb:"semibold"},"utility-duo":{"fa-semibold":"semibold",faudsb:"semibold"},"utility-fill":{"fa-semibold":"semibold",faufsb:"semibold"}},xn={GROUP:"duotone-group",PRIMARY:"primary",SECONDARY:"secondary"},Ba=["fa-classic","fa-duotone","fa-sharp","fa-sharp-duotone","fa-thumbprint","fa-whiteboard","fa-notdog","fa-notdog-duo","fa-chisel","fa-etch","fa-jelly","fa-jelly-fill","fa-jelly-duo","fa-slab","fa-slab-press","fa-utility","fa-utility-duo","fa-utility-fill"],P="classic",xe="duotone",Ya="sharp",Va="sharp-duotone",Ha="chisel",Ga="etch",Ja="jelly",qa="jelly-duo",Xa="jelly-fill",Ka="notdog",Qa="notdog-duo",Za="slab",er="slab-press",tr="thumbprint",ar="utility",rr="utility-duo",nr="utility-fill",sr="whiteboard",wn="Classic",Sn="Duotone",Nn="Sharp",kn="Sharp Duotone",An="Chisel",In="Etch",jn="Jelly",En="Jelly Duo",_n="Jelly Fill",Cn="Notdog",Pn="Notdog Duo",On="Slab",Fn="Slab Press",Tn="Thumbprint",$n="Utility",Rn="Utility Duo",Ln="Utility Fill",Dn="Whiteboard",ir=[P,xe,Ya,Va,Ha,Ga,Ja,qa,Xa,Ka,Qa,Za,er,tr,ar,rr,nr,sr];et={},x(x(x(x(x(x(x(x(x(x(et,P,wn),xe,Sn),Ya,Nn),Va,kn),Ha,An),Ga,In),Ja,jn),qa,En),Xa,_n),Ka,Cn),x(x(x(x(x(x(x(x(et,Qa,Pn),Za,On),er,Fn),tr,Tn),ar,$n),rr,Rn),nr,Ln),sr,Dn);var Mn={classic:{900:"fas",400:"far",normal:"far",300:"fal",100:"fat"},duotone:{900:"fad",400:"fadr",300:"fadl",100:"fadt"},sharp:{900:"fass",400:"fasr",300:"fasl",100:"fast"},"sharp-duotone":{900:"fasds",400:"fasdr",300:"fasdl",100:"fasdt"},slab:{400:"faslr"},"slab-press":{400:"faslpr"},whiteboard:{600:"fawsb"},thumbprint:{300:"fatl"},notdog:{900:"fans"},"notdog-duo":{900:"fands"},etch:{900:"faes"},chisel:{400:"facr"},jelly:{400:"fajr"},"jelly-fill":{400:"fajfr"},"jelly-duo":{400:"fajdr"},utility:{600:"fausb"},"utility-duo":{600:"faudsb"},"utility-fill":{600:"faufsb"}},zn={"Font Awesome 7 Free":{900:"fas",400:"far"},"Font Awesome 7 Pro":{900:"fas",400:"far",normal:"far",300:"fal",100:"fat"},"Font Awesome 7 Brands":{400:"fab",normal:"fab"},"Font Awesome 7 Duotone":{900:"fad",400:"fadr",normal:"fadr",300:"fadl",100:"fadt"},"Font Awesome 7 Sharp":{900:"fass",400:"fasr",normal:"fasr",300:"fasl",100:"fast"},"Font Awesome 7 Sharp Duotone":{900:"fasds",400:"fasdr",normal:"fasdr",300:"fasdl",100:"fasdt"},"Font Awesome 7 Jelly":{400:"fajr",normal:"fajr"},"Font Awesome 7 Jelly Fill":{400:"fajfr",normal:"fajfr"},"Font Awesome 7 Jelly Duo":{400:"fajdr",normal:"fajdr"},"Font Awesome 7 Slab":{400:"faslr",normal:"faslr"},"Font Awesome 7 Slab Press":{400:"faslpr",normal:"faslpr"},"Font Awesome 7 Thumbprint":{300:"fatl",normal:"fatl"},"Font Awesome 7 Notdog":{900:"fans",normal:"fans"},"Font Awesome 7 Notdog Duo":{900:"fands",normal:"fands"},"Font Awesome 7 Etch":{900:"faes",normal:"faes"},"Font Awesome 7 Chisel":{400:"facr",normal:"facr"},"Font Awesome 7 Whiteboard":{600:"fawsb",normal:"fawsb"},"Font Awesome 7 Utility":{600:"fausb",normal:"fausb"},"Font Awesome 7 Utility Duo":{600:"faudsb",normal:"faudsb"},"Font Awesome 7 Utility Fill":{600:"faufsb",normal:"faufsb"}},Wn=new Map([["classic",{defaultShortPrefixId:"fas",defaultStyleId:"solid",styleIds:["solid","regular","light","thin","brands"],futureStyleIds:[],defaultFontWeight:900}],["duotone",{defaultShortPrefixId:"fad",defaultStyleId:"solid",styleIds:["solid","regular","light","thin"],futureStyleIds:[],defaultFontWeight:900}],["sharp",{defaultShortPrefixId:"fass",defaultStyleId:"solid",styleIds:["solid","regular","light","thin"],futureStyleIds:[],defaultFontWeight:900}],["sharp-duotone",{defaultShortPrefixId:"fasds",defaultStyleId:"solid",styleIds:["solid","regular","light","thin"],futureStyleIds:[],defaultFontWeight:900}],["chisel",{defaultShortPrefixId:"facr",defaultStyleId:"regular",styleIds:["regular"],futureStyleIds:[],defaultFontWeight:400}],["etch",{defaultShortPrefixId:"faes",defaultStyleId:"solid",styleIds:["solid"],futureStyleIds:[],defaultFontWeight:900}],["jelly",{defaultShortPrefixId:"fajr",defaultStyleId:"regular",styleIds:["regular"],futureStyleIds:[],defaultFontWeight:400}],["jelly-duo",{defaultShortPrefixId:"fajdr",defaultStyleId:"regular",styleIds:["regular"],futureStyleIds:[],defaultFontWeight:400}],["jelly-fill",{defaultShortPrefixId:"fajfr",defaultStyleId:"regular",styleIds:["regular"],futureStyleIds:[],defaultFontWeight:400}],["notdog",{defaultShortPrefixId:"fans",defaultStyleId:"solid",styleIds:["solid"],futureStyleIds:[],defaultFontWeight:900}],["notdog-duo",{defaultShortPrefixId:"fands",defaultStyleId:"solid",styleIds:["solid"],futureStyleIds:[],defaultFontWeight:900}],["slab",{defaultShortPrefixId:"faslr",defaultStyleId:"regular",styleIds:["regular"],futureStyleIds:[],defaultFontWeight:400}],["slab-press",{defaultShortPrefixId:"faslpr",defaultStyleId:"regular",styleIds:["regular"],futureStyleIds:[],defaultFontWeight:400}],["thumbprint",{defaultShortPrefixId:"fatl",defaultStyleId:"light",styleIds:["light"],futureStyleIds:[],defaultFontWeight:300}],["utility",{defaultShortPrefixId:"fausb",defaultStyleId:"semibold",styleIds:["semibold"],futureStyleIds:[],defaultFontWeight:600}],["utility-duo",{defaultShortPrefixId:"faudsb",defaultStyleId:"semibold",styleIds:["semibold"],futureStyleIds:[],defaultFontWeight:600}],["utility-fill",{defaultShortPrefixId:"faufsb",defaultStyleId:"semibold",styleIds:["semibold"],futureStyleIds:[],defaultFontWeight:600}],["whiteboard",{defaultShortPrefixId:"fawsb",defaultStyleId:"semibold",styleIds:["semibold"],futureStyleIds:[],defaultFontWeight:600}]]),Un={chisel:{regular:"facr"},classic:{brands:"fab",light:"fal",regular:"far",solid:"fas",thin:"fat"},duotone:{light:"fadl",regular:"fadr",solid:"fad",thin:"fadt"},etch:{solid:"faes"},jelly:{regular:"fajr"},"jelly-duo":{regular:"fajdr"},"jelly-fill":{regular:"fajfr"},notdog:{solid:"fans"},"notdog-duo":{solid:"fands"},sharp:{light:"fasl",regular:"fasr",solid:"fass",thin:"fast"},"sharp-duotone":{light:"fasdl",regular:"fasdr",solid:"fasds",thin:"fasdt"},slab:{regular:"faslr"},"slab-press":{regular:"faslpr"},thumbprint:{light:"fatl"},utility:{semibold:"fausb"},"utility-duo":{semibold:"faudsb"},"utility-fill":{semibold:"faufsb"},whiteboard:{semibold:"fawsb"}},or=["fak","fa-kit","fakd","fa-kit-duotone"],na={kit:{fak:"kit","fa-kit":"kit"},"kit-duotone":{fakd:"kit-duotone","fa-kit-duotone":"kit-duotone"}},Bn=["kit"],Yn="kit",Vn="kit-duotone",Hn="Kit",Gn="Kit Duotone";x(x({},Yn,Hn),Vn,Gn);var Jn={kit:{"fa-kit":"fak"}},qn={"Font Awesome Kit":{400:"fak",normal:"fak"},"Font Awesome Kit Duotone":{400:"fakd",normal:"fakd"}},Xn={kit:{fak:"fa-kit"}},sa={kit:{kit:"fak"},"kit-duotone":{"kit-duotone":"fakd"}},tt,$e={GROUP:"duotone-group",SWAP_OPACITY:"swap-opacity",PRIMARY:"primary",SECONDARY:"secondary"},Kn=["fa-classic","fa-duotone","fa-sharp","fa-sharp-duotone","fa-thumbprint","fa-whiteboard","fa-notdog","fa-notdog-duo","fa-chisel","fa-etch","fa-jelly","fa-jelly-fill","fa-jelly-duo","fa-slab","fa-slab-press","fa-utility","fa-utility-duo","fa-utility-fill"],Qn="classic",Zn="duotone",es="sharp",ts="sharp-duotone",as="chisel",rs="etch",ns="jelly",ss="jelly-duo",is="jelly-fill",os="notdog",ls="notdog-duo",fs="slab",cs="slab-press",us="thumbprint",ds="utility",ms="utility-duo",hs="utility-fill",ps="whiteboard",gs="Classic",vs="Duotone",bs="Sharp",ys="Sharp Duotone",xs="Chisel",ws="Etch",Ss="Jelly",Ns="Jelly Duo",ks="Jelly Fill",As="Notdog",Is="Notdog Duo",js="Slab",Es="Slab Press",_s="Thumbprint",Cs="Utility",Ps="Utility Duo",Os="Utility Fill",Fs="Whiteboard";tt={},x(x(x(x(x(x(x(x(x(x(tt,Qn,gs),Zn,vs),es,bs),ts,ys),as,xs),rs,ws),ns,Ss),ss,Ns),is,ks),os,As),x(x(x(x(x(x(x(x(tt,ls,Is),fs,js),cs,Es),us,_s),ds,Cs),ms,Ps),hs,Os),ps,Fs);var Ts="kit",$s="kit-duotone",Rs="Kit",Ls="Kit Duotone";x(x({},Ts,Rs),$s,Ls);var Ds={classic:{"fa-brands":"fab","fa-duotone":"fad","fa-light":"fal","fa-regular":"far","fa-solid":"fas","fa-thin":"fat"},duotone:{"fa-regular":"fadr","fa-light":"fadl","fa-thin":"fadt"},sharp:{"fa-solid":"fass","fa-regular":"fasr","fa-light":"fasl","fa-thin":"fast"},"sharp-duotone":{"fa-solid":"fasds","fa-regular":"fasdr","fa-light":"fasdl","fa-thin":"fasdt"},slab:{"fa-regular":"faslr"},"slab-press":{"fa-regular":"faslpr"},whiteboard:{"fa-semibold":"fawsb"},thumbprint:{"fa-light":"fatl"},notdog:{"fa-solid":"fans"},"notdog-duo":{"fa-solid":"fands"},etch:{"fa-solid":"faes"},jelly:{"fa-regular":"fajr"},"jelly-fill":{"fa-regular":"fajfr"},"jelly-duo":{"fa-regular":"fajdr"},chisel:{"fa-regular":"facr"},utility:{"fa-semibold":"fausb"},"utility-duo":{"fa-semibold":"faudsb"},"utility-fill":{"fa-semibold":"faufsb"}},Ms={classic:["fas","far","fal","fat","fad"],duotone:["fadr","fadl","fadt"],sharp:["fass","fasr","fasl","fast"],"sharp-duotone":["fasds","fasdr","fasdl","fasdt"],slab:["faslr"],"slab-press":["faslpr"],whiteboard:["fawsb"],thumbprint:["fatl"],notdog:["fans"],"notdog-duo":["fands"],etch:["faes"],jelly:["fajr"],"jelly-fill":["fajfr"],"jelly-duo":["fajdr"],chisel:["facr"],utility:["fausb"],"utility-duo":["faudsb"],"utility-fill":["faufsb"]},ct={classic:{fab:"fa-brands",fad:"fa-duotone",fal:"fa-light",far:"fa-regular",fas:"fa-solid",fat:"fa-thin"},duotone:{fadr:"fa-regular",fadl:"fa-light",fadt:"fa-thin"},sharp:{fass:"fa-solid",fasr:"fa-regular",fasl:"fa-light",fast:"fa-thin"},"sharp-duotone":{fasds:"fa-solid",fasdr:"fa-regular",fasdl:"fa-light",fasdt:"fa-thin"},slab:{faslr:"fa-regular"},"slab-press":{faslpr:"fa-regular"},whiteboard:{fawsb:"fa-semibold"},thumbprint:{fatl:"fa-light"},notdog:{fans:"fa-solid"},"notdog-duo":{fands:"fa-solid"},etch:{faes:"fa-solid"},jelly:{fajr:"fa-regular"},"jelly-fill":{fajfr:"fa-regular"},"jelly-duo":{fajdr:"fa-regular"},chisel:{facr:"fa-regular"},utility:{fausb:"fa-semibold"},"utility-duo":{faudsb:"fa-semibold"},"utility-fill":{faufsb:"fa-semibold"}},zs=["fa-solid","fa-regular","fa-light","fa-thin","fa-duotone","fa-brands","fa-semibold"],lr=["fa","fas","far","fal","fat","fad","fadr","fadl","fadt","fab","fass","fasr","fasl","fast","fasds","fasdr","fasdl","fasdt","faslr","faslpr","fawsb","fatl","fans","fands","faes","fajr","fajfr","fajdr","facr","fausb","faudsb","faufsb"].concat(Kn,zs),Ws=["solid","regular","light","thin","duotone","brands","semibold"],fr=[1,2,3,4,5,6,7,8,9,10],Us=fr.concat([11,12,13,14,15,16,17,18,19,20]),Bs=["aw","fw","pull-left","pull-right"],Ys=[].concat(L(Object.keys(Ms)),Ws,Bs,["2xs","xs","sm","lg","xl","2xl","beat","border","fade","beat-fade","bounce","flip-both","flip-horizontal","flip-vertical","flip","inverse","layers","layers-bottom-left","layers-bottom-right","layers-counter","layers-text","layers-top-left","layers-top-right","li","pull-end","pull-start","pulse","rotate-180","rotate-270","rotate-90","rotate-by","shake","spin-pulse","spin-reverse","spin","stack-1x","stack-2x","stack","ul","width-auto","width-fixed",$e.GROUP,$e.SWAP_OPACITY,$e.PRIMARY,$e.SECONDARY]).concat(fr.map(function(e){return"".concat(e,"x")})).concat(Us.map(function(e){return"w-".concat(e)})),Vs={"Font Awesome 5 Free":{900:"fas",400:"far"},"Font Awesome 5 Pro":{900:"fas",400:"far",normal:"far",300:"fal"},"Font Awesome 5 Brands":{400:"fab",normal:"fab"},"Font Awesome 5 Duotone":{900:"fad"}},B="___FONT_AWESOME___",ut=16,cr="fa",ur="svg-inline--fa",te="data-fa-i2svg",dt="data-fa-pseudo-element",Hs="data-fa-pseudo-element-pending",jt="data-prefix",Et="data-icon",ia="fontawesome-i2svg",Gs="async",Js=["HTML","HEAD","STYLE","SCRIPT"],dr=["::before","::after",":before",":after"],mr=(function(){try{return!0}catch{return!1}})();function we(e){return new Proxy(e,{get:function(a,r){return r in a?a[r]:a[P]}})}var hr=m({},Ua);hr[P]=m(m(m(m({},{"fa-duotone":"duotone"}),Ua[P]),na.kit),na["kit-duotone"]);var qs=we(hr),mt=m({},Un);mt[P]=m(m(m(m({},{duotone:"fad"}),mt[P]),sa.kit),sa["kit-duotone"]);var oa=we(mt),ht=m({},ct);ht[P]=m(m({},ht[P]),Xn.kit);var _t=we(ht),pt=m({},Ds);pt[P]=m(m({},pt[P]),Jn.kit);we(pt);var Xs=bn,pr="fa-layers-text",Ks=yn,Qs=m({},Mn);we(Qs);var Zs=["class","data-prefix","data-icon","data-fa-transform","data-fa-mask"],at=xn,ei=[].concat(L(Bn),L(Ys)),pe=G.FontAwesomeConfig||{};function ti(e){var t=E.querySelector("script["+e+"]");if(t)return t.getAttribute(e)}function ai(e){return e===""?!0:e==="false"?!1:e==="true"?!0:e}if(E&&typeof E.querySelector=="function"){var ri=[["data-family-prefix","familyPrefix"],["data-css-prefix","cssPrefix"],["data-family-default","familyDefault"],["data-style-default","styleDefault"],["data-replacement-class","replacementClass"],["data-auto-replace-svg","autoReplaceSvg"],["data-auto-add-css","autoAddCss"],["data-search-pseudo-elements","searchPseudoElements"],["data-search-pseudo-elements-warnings","searchPseudoElementsWarnings"],["data-search-pseudo-elements-full-scan","searchPseudoElementsFullScan"],["data-observe-mutations","observeMutations"],["data-mutate-approach","mutateApproach"],["data-keep-original-source","keepOriginalSource"],["data-measure-performance","measurePerformance"],["data-show-missing-icons","showMissingIcons"]];ri.forEach(function(e){var t=Be(e,2),a=t[0],r=t[1],n=ai(ti(a));n!=null&&(pe[r]=n)})}var gr={styleDefault:"solid",familyDefault:P,cssPrefix:cr,replacementClass:ur,autoReplaceSvg:!0,autoAddCss:!0,searchPseudoElements:!1,searchPseudoElementsWarnings:!0,searchPseudoElementsFullScan:!1,observeMutations:!0,mutateApproach:"async",keepOriginalSource:!0,measurePerformance:!1,showMissingIcons:!0};pe.familyPrefix&&(pe.cssPrefix=pe.familyPrefix);var ce=m(m({},gr),pe);ce.autoReplaceSvg||(ce.observeMutations=!1);var v={};Object.keys(gr).forEach(function(e){Object.defineProperty(v,e,{enumerable:!0,set:function(a){ce[e]=a,ge.forEach(function(r){return r(v)})},get:function(){return ce[e]}})});Object.defineProperty(v,"familyPrefix",{enumerable:!0,set:function(t){ce.cssPrefix=t,ge.forEach(function(a){return a(v)})},get:function(){return ce.cssPrefix}});G.FontAwesomeConfig=v;var ge=[];function ni(e){return ge.push(e),function(){ge.splice(ge.indexOf(e),1)}}var ie=ut,M={size:16,x:0,y:0,rotate:0,flipX:!1,flipY:!1};function si(e){if(!(!e||!V)){var t=E.createElement("style");t.setAttribute("type","text/css"),t.innerHTML=e;for(var a=E.head.childNodes,r=null,n=a.length-1;n>-1;n--){var i=a[n],s=(i.tagName||"").toUpperCase();["STYLE","LINK"].indexOf(s)>-1&&(r=i)}return E.head.insertBefore(t,r),e}}var ii="0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";function la(){for(var e=12,t="";e-- >0;)t+=ii[Math.random()*62|0];return t}function ue(e){for(var t=[],a=(e||[]).length>>>0;a--;)t[a]=e[a];return t}function Ct(e){return e.classList?ue(e.classList):(e.getAttribute("class")||"").split(" ").filter(function(t){return t})}function vr(e){return"".concat(e).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/'/g,"&#39;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function oi(e){return Object.keys(e||{}).reduce(function(t,a){return t+"".concat(a,'="').concat(vr(e[a]),'" ')},"").trim()}function Ye(e){return Object.keys(e||{}).reduce(function(t,a){return t+"".concat(a,": ").concat(e[a].trim(),";")},"")}function Pt(e){return e.size!==M.size||e.x!==M.x||e.y!==M.y||e.rotate!==M.rotate||e.flipX||e.flipY}function li(e){var t=e.transform,a=e.containerWidth,r=e.iconWidth,n={transform:"translate(".concat(a/2," 256)")},i="translate(".concat(t.x*32,", ").concat(t.y*32,") "),s="scale(".concat(t.size/16*(t.flipX?-1:1),", ").concat(t.size/16*(t.flipY?-1:1),") "),l="rotate(".concat(t.rotate," 0 0)"),c={transform:"".concat(i," ").concat(s," ").concat(l)},h={transform:"translate(".concat(r/2*-1," -256)")};return{outer:n,inner:c,path:h}}function fi(e){var t=e.transform,a=e.width,r=a===void 0?ut:a,n=e.height,i=n===void 0?ut:n,s="";return Wa?s+="translate(".concat(t.x/ie-r/2,"em, ").concat(t.y/ie-i/2,"em) "):s+="translate(calc(-50% + ".concat(t.x/ie,"em), calc(-50% + ").concat(t.y/ie,"em)) "),s+="scale(".concat(t.size/ie*(t.flipX?-1:1),", ").concat(t.size/ie*(t.flipY?-1:1),") "),s+="rotate(".concat(t.rotate,"deg) "),s}var ci=`:root, :host {
  --fa-font-solid: normal 900 1em/1 "Font Awesome 7 Free";
  --fa-font-regular: normal 400 1em/1 "Font Awesome 7 Free";
  --fa-font-light: normal 300 1em/1 "Font Awesome 7 Pro";
  --fa-font-thin: normal 100 1em/1 "Font Awesome 7 Pro";
  --fa-font-duotone: normal 900 1em/1 "Font Awesome 7 Duotone";
  --fa-font-duotone-regular: normal 400 1em/1 "Font Awesome 7 Duotone";
  --fa-font-duotone-light: normal 300 1em/1 "Font Awesome 7 Duotone";
  --fa-font-duotone-thin: normal 100 1em/1 "Font Awesome 7 Duotone";
  --fa-font-brands: normal 400 1em/1 "Font Awesome 7 Brands";
  --fa-font-sharp-solid: normal 900 1em/1 "Font Awesome 7 Sharp";
  --fa-font-sharp-regular: normal 400 1em/1 "Font Awesome 7 Sharp";
  --fa-font-sharp-light: normal 300 1em/1 "Font Awesome 7 Sharp";
  --fa-font-sharp-thin: normal 100 1em/1 "Font Awesome 7 Sharp";
  --fa-font-sharp-duotone-solid: normal 900 1em/1 "Font Awesome 7 Sharp Duotone";
  --fa-font-sharp-duotone-regular: normal 400 1em/1 "Font Awesome 7 Sharp Duotone";
  --fa-font-sharp-duotone-light: normal 300 1em/1 "Font Awesome 7 Sharp Duotone";
  --fa-font-sharp-duotone-thin: normal 100 1em/1 "Font Awesome 7 Sharp Duotone";
  --fa-font-slab-regular: normal 400 1em/1 "Font Awesome 7 Slab";
  --fa-font-slab-press-regular: normal 400 1em/1 "Font Awesome 7 Slab Press";
  --fa-font-whiteboard-semibold: normal 600 1em/1 "Font Awesome 7 Whiteboard";
  --fa-font-thumbprint-light: normal 300 1em/1 "Font Awesome 7 Thumbprint";
  --fa-font-notdog-solid: normal 900 1em/1 "Font Awesome 7 Notdog";
  --fa-font-notdog-duo-solid: normal 900 1em/1 "Font Awesome 7 Notdog Duo";
  --fa-font-etch-solid: normal 900 1em/1 "Font Awesome 7 Etch";
  --fa-font-jelly-regular: normal 400 1em/1 "Font Awesome 7 Jelly";
  --fa-font-jelly-fill-regular: normal 400 1em/1 "Font Awesome 7 Jelly Fill";
  --fa-font-jelly-duo-regular: normal 400 1em/1 "Font Awesome 7 Jelly Duo";
  --fa-font-chisel-regular: normal 400 1em/1 "Font Awesome 7 Chisel";
  --fa-font-utility-semibold: normal 600 1em/1 "Font Awesome 7 Utility";
  --fa-font-utility-duo-semibold: normal 600 1em/1 "Font Awesome 7 Utility Duo";
  --fa-font-utility-fill-semibold: normal 600 1em/1 "Font Awesome 7 Utility Fill";
}

.svg-inline--fa {
  box-sizing: content-box;
  display: var(--fa-display, inline-block);
  height: 1em;
  overflow: visible;
  vertical-align: -0.125em;
  width: var(--fa-width, 1.25em);
}
.svg-inline--fa.fa-2xs {
  vertical-align: 0.1em;
}
.svg-inline--fa.fa-xs {
  vertical-align: 0em;
}
.svg-inline--fa.fa-sm {
  vertical-align: -0.0714285714em;
}
.svg-inline--fa.fa-lg {
  vertical-align: -0.2em;
}
.svg-inline--fa.fa-xl {
  vertical-align: -0.25em;
}
.svg-inline--fa.fa-2xl {
  vertical-align: -0.3125em;
}
.svg-inline--fa.fa-pull-left,
.svg-inline--fa .fa-pull-start {
  float: inline-start;
  margin-inline-end: var(--fa-pull-margin, 0.3em);
}
.svg-inline--fa.fa-pull-right,
.svg-inline--fa .fa-pull-end {
  float: inline-end;
  margin-inline-start: var(--fa-pull-margin, 0.3em);
}
.svg-inline--fa.fa-li {
  width: var(--fa-li-width, 2em);
  inset-inline-start: calc(-1 * var(--fa-li-width, 2em));
  inset-block-start: 0.25em; /* syncing vertical alignment with Web Font rendering */
}

.fa-layers-counter, .fa-layers-text {
  display: inline-block;
  position: absolute;
  text-align: center;
}

.fa-layers {
  display: inline-block;
  height: 1em;
  position: relative;
  text-align: center;
  vertical-align: -0.125em;
  width: var(--fa-width, 1.25em);
}
.fa-layers .svg-inline--fa {
  inset: 0;
  margin: auto;
  position: absolute;
  transform-origin: center center;
}

.fa-layers-text {
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  transform-origin: center center;
}

.fa-layers-counter {
  background-color: var(--fa-counter-background-color, #ff253a);
  border-radius: var(--fa-counter-border-radius, 1em);
  box-sizing: border-box;
  color: var(--fa-inverse, #fff);
  line-height: var(--fa-counter-line-height, 1);
  max-width: var(--fa-counter-max-width, 5em);
  min-width: var(--fa-counter-min-width, 1.5em);
  overflow: hidden;
  padding: var(--fa-counter-padding, 0.25em 0.5em);
  right: var(--fa-right, 0);
  text-overflow: ellipsis;
  top: var(--fa-top, 0);
  transform: scale(var(--fa-counter-scale, 0.25));
  transform-origin: top right;
}

.fa-layers-bottom-right {
  bottom: var(--fa-bottom, 0);
  right: var(--fa-right, 0);
  top: auto;
  transform: scale(var(--fa-layers-scale, 0.25));
  transform-origin: bottom right;
}

.fa-layers-bottom-left {
  bottom: var(--fa-bottom, 0);
  left: var(--fa-left, 0);
  right: auto;
  top: auto;
  transform: scale(var(--fa-layers-scale, 0.25));
  transform-origin: bottom left;
}

.fa-layers-top-right {
  top: var(--fa-top, 0);
  right: var(--fa-right, 0);
  transform: scale(var(--fa-layers-scale, 0.25));
  transform-origin: top right;
}

.fa-layers-top-left {
  left: var(--fa-left, 0);
  right: auto;
  top: var(--fa-top, 0);
  transform: scale(var(--fa-layers-scale, 0.25));
  transform-origin: top left;
}

.fa-1x {
  font-size: 1em;
}

.fa-2x {
  font-size: 2em;
}

.fa-3x {
  font-size: 3em;
}

.fa-4x {
  font-size: 4em;
}

.fa-5x {
  font-size: 5em;
}

.fa-6x {
  font-size: 6em;
}

.fa-7x {
  font-size: 7em;
}

.fa-8x {
  font-size: 8em;
}

.fa-9x {
  font-size: 9em;
}

.fa-10x {
  font-size: 10em;
}

.fa-2xs {
  font-size: calc(10 / 16 * 1em); /* converts a 10px size into an em-based value that's relative to the scale's 16px base */
  line-height: calc(1 / 10 * 1em); /* sets the line-height of the icon back to that of it's parent */
  vertical-align: calc((6 / 10 - 0.375) * 1em); /* vertically centers the icon taking into account the surrounding text's descender */
}

.fa-xs {
  font-size: calc(12 / 16 * 1em); /* converts a 12px size into an em-based value that's relative to the scale's 16px base */
  line-height: calc(1 / 12 * 1em); /* sets the line-height of the icon back to that of it's parent */
  vertical-align: calc((6 / 12 - 0.375) * 1em); /* vertically centers the icon taking into account the surrounding text's descender */
}

.fa-sm {
  font-size: calc(14 / 16 * 1em); /* converts a 14px size into an em-based value that's relative to the scale's 16px base */
  line-height: calc(1 / 14 * 1em); /* sets the line-height of the icon back to that of it's parent */
  vertical-align: calc((6 / 14 - 0.375) * 1em); /* vertically centers the icon taking into account the surrounding text's descender */
}

.fa-lg {
  font-size: calc(20 / 16 * 1em); /* converts a 20px size into an em-based value that's relative to the scale's 16px base */
  line-height: calc(1 / 20 * 1em); /* sets the line-height of the icon back to that of it's parent */
  vertical-align: calc((6 / 20 - 0.375) * 1em); /* vertically centers the icon taking into account the surrounding text's descender */
}

.fa-xl {
  font-size: calc(24 / 16 * 1em); /* converts a 24px size into an em-based value that's relative to the scale's 16px base */
  line-height: calc(1 / 24 * 1em); /* sets the line-height of the icon back to that of it's parent */
  vertical-align: calc((6 / 24 - 0.375) * 1em); /* vertically centers the icon taking into account the surrounding text's descender */
}

.fa-2xl {
  font-size: calc(32 / 16 * 1em); /* converts a 32px size into an em-based value that's relative to the scale's 16px base */
  line-height: calc(1 / 32 * 1em); /* sets the line-height of the icon back to that of it's parent */
  vertical-align: calc((6 / 32 - 0.375) * 1em); /* vertically centers the icon taking into account the surrounding text's descender */
}

.fa-width-auto {
  --fa-width: auto;
}

.fa-fw,
.fa-width-fixed {
  --fa-width: 1.25em;
}

.fa-ul {
  list-style-type: none;
  margin-inline-start: var(--fa-li-margin, 2.5em);
  padding-inline-start: 0;
}
.fa-ul > li {
  position: relative;
}

.fa-li {
  inset-inline-start: calc(-1 * var(--fa-li-width, 2em));
  position: absolute;
  text-align: center;
  width: var(--fa-li-width, 2em);
  line-height: inherit;
}

/* Heads Up: Bordered Icons will not be supported in the future!
  - This feature will be deprecated in the next major release of Font Awesome (v8)!
  - You may continue to use it in this version *v7), but it will not be supported in Font Awesome v8.
*/
/* Notes:
* --@{v.$css-prefix}-border-width = 1/16 by default (to render as ~1px based on a 16px default font-size)
* --@{v.$css-prefix}-border-padding =
  ** 3/16 for vertical padding (to give ~2px of vertical whitespace around an icon considering it's vertical alignment)
  ** 4/16 for horizontal padding (to give ~4px of horizontal whitespace around an icon)
*/
.fa-border {
  border-color: var(--fa-border-color, #eee);
  border-radius: var(--fa-border-radius, 0.1em);
  border-style: var(--fa-border-style, solid);
  border-width: var(--fa-border-width, 0.0625em);
  box-sizing: var(--fa-border-box-sizing, content-box);
  padding: var(--fa-border-padding, 0.1875em 0.25em);
}

.fa-pull-left,
.fa-pull-start {
  float: inline-start;
  margin-inline-end: var(--fa-pull-margin, 0.3em);
}

.fa-pull-right,
.fa-pull-end {
  float: inline-end;
  margin-inline-start: var(--fa-pull-margin, 0.3em);
}

.fa-beat {
  animation-name: fa-beat;
  animation-delay: var(--fa-animation-delay, 0s);
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 1s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, ease-in-out);
}

.fa-bounce {
  animation-name: fa-bounce;
  animation-delay: var(--fa-animation-delay, 0s);
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 1s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, cubic-bezier(0.28, 0.84, 0.42, 1));
}

.fa-fade {
  animation-name: fa-fade;
  animation-delay: var(--fa-animation-delay, 0s);
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 1s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, cubic-bezier(0.4, 0, 0.6, 1));
}

.fa-beat-fade {
  animation-name: fa-beat-fade;
  animation-delay: var(--fa-animation-delay, 0s);
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 1s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, cubic-bezier(0.4, 0, 0.6, 1));
}

.fa-flip {
  animation-name: fa-flip;
  animation-delay: var(--fa-animation-delay, 0s);
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 1s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, ease-in-out);
}

.fa-shake {
  animation-name: fa-shake;
  animation-delay: var(--fa-animation-delay, 0s);
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 1s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, linear);
}

.fa-spin {
  animation-name: fa-spin;
  animation-delay: var(--fa-animation-delay, 0s);
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 2s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, linear);
}

.fa-spin-reverse {
  --fa-animation-direction: reverse;
}

.fa-pulse,
.fa-spin-pulse {
  animation-name: fa-spin;
  animation-direction: var(--fa-animation-direction, normal);
  animation-duration: var(--fa-animation-duration, 1s);
  animation-iteration-count: var(--fa-animation-iteration-count, infinite);
  animation-timing-function: var(--fa-animation-timing, steps(8));
}

@media (prefers-reduced-motion: reduce) {
  .fa-beat,
  .fa-bounce,
  .fa-fade,
  .fa-beat-fade,
  .fa-flip,
  .fa-pulse,
  .fa-shake,
  .fa-spin,
  .fa-spin-pulse {
    animation: none !important;
    transition: none !important;
  }
}
@keyframes fa-beat {
  0%, 90% {
    transform: scale(1);
  }
  45% {
    transform: scale(var(--fa-beat-scale, 1.25));
  }
}
@keyframes fa-bounce {
  0% {
    transform: scale(1, 1) translateY(0);
  }
  10% {
    transform: scale(var(--fa-bounce-start-scale-x, 1.1), var(--fa-bounce-start-scale-y, 0.9)) translateY(0);
  }
  30% {
    transform: scale(var(--fa-bounce-jump-scale-x, 0.9), var(--fa-bounce-jump-scale-y, 1.1)) translateY(var(--fa-bounce-height, -0.5em));
  }
  50% {
    transform: scale(var(--fa-bounce-land-scale-x, 1.05), var(--fa-bounce-land-scale-y, 0.95)) translateY(0);
  }
  57% {
    transform: scale(1, 1) translateY(var(--fa-bounce-rebound, -0.125em));
  }
  64% {
    transform: scale(1, 1) translateY(0);
  }
  100% {
    transform: scale(1, 1) translateY(0);
  }
}
@keyframes fa-fade {
  50% {
    opacity: var(--fa-fade-opacity, 0.4);
  }
}
@keyframes fa-beat-fade {
  0%, 100% {
    opacity: var(--fa-beat-fade-opacity, 0.4);
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(var(--fa-beat-fade-scale, 1.125));
  }
}
@keyframes fa-flip {
  50% {
    transform: rotate3d(var(--fa-flip-x, 0), var(--fa-flip-y, 1), var(--fa-flip-z, 0), var(--fa-flip-angle, -180deg));
  }
}
@keyframes fa-shake {
  0% {
    transform: rotate(-15deg);
  }
  4% {
    transform: rotate(15deg);
  }
  8%, 24% {
    transform: rotate(-18deg);
  }
  12%, 28% {
    transform: rotate(18deg);
  }
  16% {
    transform: rotate(-22deg);
  }
  20% {
    transform: rotate(22deg);
  }
  32% {
    transform: rotate(-12deg);
  }
  36% {
    transform: rotate(12deg);
  }
  40%, 100% {
    transform: rotate(0deg);
  }
}
@keyframes fa-spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
.fa-rotate-90 {
  transform: rotate(90deg);
}

.fa-rotate-180 {
  transform: rotate(180deg);
}

.fa-rotate-270 {
  transform: rotate(270deg);
}

.fa-flip-horizontal {
  transform: scale(-1, 1);
}

.fa-flip-vertical {
  transform: scale(1, -1);
}

.fa-flip-both,
.fa-flip-horizontal.fa-flip-vertical {
  transform: scale(-1, -1);
}

.fa-rotate-by {
  transform: rotate(var(--fa-rotate-angle, 0));
}

.svg-inline--fa .fa-primary {
  fill: var(--fa-primary-color, currentColor);
  opacity: var(--fa-primary-opacity, 1);
}

.svg-inline--fa .fa-secondary {
  fill: var(--fa-secondary-color, currentColor);
  opacity: var(--fa-secondary-opacity, 0.4);
}

.svg-inline--fa.fa-swap-opacity .fa-primary {
  opacity: var(--fa-secondary-opacity, 0.4);
}

.svg-inline--fa.fa-swap-opacity .fa-secondary {
  opacity: var(--fa-primary-opacity, 1);
}

.svg-inline--fa mask .fa-primary,
.svg-inline--fa mask .fa-secondary {
  fill: black;
}

.svg-inline--fa.fa-inverse {
  fill: var(--fa-inverse, #fff);
}

.fa-stack {
  display: inline-block;
  height: 2em;
  line-height: 2em;
  position: relative;
  vertical-align: middle;
  width: 2.5em;
}

.fa-inverse {
  color: var(--fa-inverse, #fff);
}

.svg-inline--fa.fa-stack-1x {
  --fa-width: 1.25em;
  height: 1em;
  width: var(--fa-width);
}
.svg-inline--fa.fa-stack-2x {
  --fa-width: 2.5em;
  height: 2em;
  width: var(--fa-width);
}

.fa-stack-1x,
.fa-stack-2x {
  inset: 0;
  margin: auto;
  position: absolute;
  z-index: var(--fa-stack-z-index, auto);
}`;function br(){var e=cr,t=ur,a=v.cssPrefix,r=v.replacementClass,n=ci;if(a!==e||r!==t){var i=new RegExp("\\.".concat(e,"\\-"),"g"),s=new RegExp("\\--".concat(e,"\\-"),"g"),l=new RegExp("\\.".concat(t),"g");n=n.replace(i,".".concat(a,"-")).replace(s,"--".concat(a,"-")).replace(l,".".concat(r))}return n}var fa=!1;function rt(){v.autoAddCss&&!fa&&(si(br()),fa=!0)}var ui={mixout:function(){return{dom:{css:br,insertCss:rt}}},hooks:function(){return{beforeDOMElementCreation:function(){rt()},beforeI2svg:function(){rt()}}}},Y=G||{};Y[B]||(Y[B]={});Y[B].styles||(Y[B].styles={});Y[B].hooks||(Y[B].hooks={});Y[B].shims||(Y[B].shims=[]);var R=Y[B],yr=[],xr=function(){E.removeEventListener("DOMContentLoaded",xr),We=1,yr.map(function(t){return t()})},We=!1;V&&(We=(E.documentElement.doScroll?/^loaded|^c/:/^loaded|^i|^c/).test(E.readyState),We||E.addEventListener("DOMContentLoaded",xr));function di(e){V&&(We?setTimeout(e,0):yr.push(e))}function Se(e){var t=e.tag,a=e.attributes,r=a===void 0?{}:a,n=e.children,i=n===void 0?[]:n;return typeof e=="string"?vr(e):"<".concat(t," ").concat(oi(r),">").concat(i.map(Se).join(""),"</").concat(t,">")}function ca(e,t,a){if(e&&e[t]&&e[t][a])return{prefix:t,iconName:a,icon:e[t][a]}}var nt=function(t,a,r,n){var i=Object.keys(t),s=i.length,l=a,c,h,f;for(r===void 0?(c=1,f=t[i[0]]):(c=0,f=r);c<s;c++)h=i[c],f=l(f,t[h],h,t);return f};function wr(e){return L(e).length!==1?null:e.codePointAt(0).toString(16)}function ua(e){return Object.keys(e).reduce(function(t,a){var r=e[a],n=!!r.icon;return n?t[r.iconName]=r.icon:t[a]=r,t},{})}function gt(e,t){var a=arguments.length>2&&arguments[2]!==void 0?arguments[2]:{},r=a.skipHooks,n=r===void 0?!1:r,i=ua(t);typeof R.hooks.addPack=="function"&&!n?R.hooks.addPack(e,ua(t)):R.styles[e]=m(m({},R.styles[e]||{}),i),e==="fas"&&gt("fa",t)}var be=R.styles,mi=R.shims,Sr=Object.keys(_t),hi=Sr.reduce(function(e,t){return e[t]=Object.keys(_t[t]),e},{}),Ot=null,Nr={},kr={},Ar={},Ir={},jr={};function pi(e){return~ei.indexOf(e)}function gi(e,t){var a=t.split("-"),r=a[0],n=a.slice(1).join("-");return r===e&&n!==""&&!pi(n)?n:null}var Er=function(){var t=function(i){return nt(be,function(s,l,c){return s[c]=nt(l,i,{}),s},{})};Nr=t(function(n,i,s){if(i[3]&&(n[i[3]]=s),i[2]){var l=i[2].filter(function(c){return typeof c=="number"});l.forEach(function(c){n[c.toString(16)]=s})}return n}),kr=t(function(n,i,s){if(n[s]=s,i[2]){var l=i[2].filter(function(c){return typeof c=="string"});l.forEach(function(c){n[c]=s})}return n}),jr=t(function(n,i,s){var l=i[2];return n[s]=s,l.forEach(function(c){n[c]=s}),n});var a="far"in be||v.autoFetchSvg,r=nt(mi,function(n,i){var s=i[0],l=i[1],c=i[2];return l==="far"&&!a&&(l="fas"),typeof s=="string"&&(n.names[s]={prefix:l,iconName:c}),typeof s=="number"&&(n.unicodes[s.toString(16)]={prefix:l,iconName:c}),n},{names:{},unicodes:{}});Ar=r.names,Ir=r.unicodes,Ot=Ve(v.styleDefault,{family:v.familyDefault})};ni(function(e){Ot=Ve(e.styleDefault,{family:v.familyDefault})});Er();function Ft(e,t){return(Nr[e]||{})[t]}function vi(e,t){return(kr[e]||{})[t]}function ee(e,t){return(jr[e]||{})[t]}function _r(e){return Ar[e]||{prefix:null,iconName:null}}function bi(e){var t=Ir[e],a=Ft("fas",e);return t||(a?{prefix:"fas",iconName:a}:null)||{prefix:null,iconName:null}}function J(){return Ot}var Cr=function(){return{prefix:null,iconName:null,rest:[]}};function yi(e){var t=P,a=Sr.reduce(function(r,n){return r[n]="".concat(v.cssPrefix,"-").concat(n),r},{});return ir.forEach(function(r){(e.includes(a[r])||e.some(function(n){return hi[r].includes(n)}))&&(t=r)}),t}function Ve(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},a=t.family,r=a===void 0?P:a,n=qs[r][e];if(r===xe&&!e)return"fad";var i=oa[r][e]||oa[r][n],s=e in R.styles?e:null,l=i||s||null;return l}function xi(e){var t=[],a=null;return e.forEach(function(r){var n=gi(v.cssPrefix,r);n?a=n:r&&t.push(r)}),{iconName:a,rest:t}}function da(e){return e.sort().filter(function(t,a,r){return r.indexOf(t)===a})}var ma=lr.concat(or);function He(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},a=t.skipLookups,r=a===void 0?!1:a,n=null,i=da(e.filter(function(g){return ma.includes(g)})),s=da(e.filter(function(g){return!ma.includes(g)})),l=i.filter(function(g){return n=g,!Ba.includes(g)}),c=Be(l,1),h=c[0],f=h===void 0?null:h,u=yi(i),p=m(m({},xi(s)),{},{prefix:Ve(f,{family:u})});return m(m(m({},p),ki({values:e,family:u,styles:be,config:v,canonical:p,givenPrefix:n})),wi(r,n,p))}function wi(e,t,a){var r=a.prefix,n=a.iconName;if(e||!r||!n)return{prefix:r,iconName:n};var i=t==="fa"?_r(n):{},s=ee(r,n);return n=i.iconName||s||n,r=i.prefix||r,r==="far"&&!be.far&&be.fas&&!v.autoFetchSvg&&(r="fas"),{prefix:r,iconName:n}}var Si=ir.filter(function(e){return e!==P||e!==xe}),Ni=Object.keys(ct).filter(function(e){return e!==P}).map(function(e){return Object.keys(ct[e])}).flat();function ki(e){var t=e.values,a=e.family,r=e.canonical,n=e.givenPrefix,i=n===void 0?"":n,s=e.styles,l=s===void 0?{}:s,c=e.config,h=c===void 0?{}:c,f=a===xe,u=t.includes("fa-duotone")||t.includes("fad"),p=h.familyDefault==="duotone",g=r.prefix==="fad"||r.prefix==="fa-duotone";if(!f&&(u||p||g)&&(r.prefix="fad"),(t.includes("fa-brands")||t.includes("fab"))&&(r.prefix="fab"),!r.prefix&&Si.includes(a)){var w=Object.keys(l).find(function(A){return Ni.includes(A)});if(w||h.autoFetchSvg){var y=Wn.get(a).defaultShortPrefixId;r.prefix=y,r.iconName=ee(r.prefix,r.iconName)||r.iconName}}return(r.prefix==="fa"||i==="fa")&&(r.prefix=J()||"fas"),r}var Ai=(function(){function e(){fn(this,e),this.definitions={}}return un(e,[{key:"add",value:function(){for(var a=this,r=arguments.length,n=new Array(r),i=0;i<r;i++)n[i]=arguments[i];var s=n.reduce(this._pullDefinitions,{});Object.keys(s).forEach(function(l){a.definitions[l]=m(m({},a.definitions[l]||{}),s[l]),gt(l,s[l]);var c=_t[P][l];c&&gt(c,s[l]),Er()})}},{key:"reset",value:function(){this.definitions={}}},{key:"_pullDefinitions",value:function(a,r){var n=r.prefix&&r.iconName&&r.icon?{0:r}:r;return Object.keys(n).map(function(i){var s=n[i],l=s.prefix,c=s.iconName,h=s.icon,f=h[2];a[l]||(a[l]={}),f.length>0&&f.forEach(function(u){typeof u=="string"&&(a[l][u]=h)}),a[l][c]=h}),a}}])})(),ha=[],le={},fe={},Ii=Object.keys(fe);function ji(e,t){var a=t.mixoutsTo;return ha=e,le={},Object.keys(fe).forEach(function(r){Ii.indexOf(r)===-1&&delete fe[r]}),ha.forEach(function(r){var n=r.mixout?r.mixout():{};if(Object.keys(n).forEach(function(s){typeof n[s]=="function"&&(a[s]=n[s]),ze(n[s])==="object"&&Object.keys(n[s]).forEach(function(l){a[s]||(a[s]={}),a[s][l]=n[s][l]})}),r.hooks){var i=r.hooks();Object.keys(i).forEach(function(s){le[s]||(le[s]=[]),le[s].push(i[s])})}r.provides&&r.provides(fe)}),a}function vt(e,t){for(var a=arguments.length,r=new Array(a>2?a-2:0),n=2;n<a;n++)r[n-2]=arguments[n];var i=le[e]||[];return i.forEach(function(s){t=s.apply(null,[t].concat(r))}),t}function ae(e){for(var t=arguments.length,a=new Array(t>1?t-1:0),r=1;r<t;r++)a[r-1]=arguments[r];var n=le[e]||[];n.forEach(function(i){i.apply(null,a)})}function q(){var e=arguments[0],t=Array.prototype.slice.call(arguments,1);return fe[e]?fe[e].apply(null,t):void 0}function bt(e){e.prefix==="fa"&&(e.prefix="fas");var t=e.iconName,a=e.prefix||J();if(t)return t=ee(a,t)||t,ca(Pr.definitions,a,t)||ca(R.styles,a,t)}var Pr=new Ai,Ei=function(){v.autoReplaceSvg=!1,v.observeMutations=!1,ae("noAuto")},_i={i2svg:function(){var t=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};return V?(ae("beforeI2svg",t),q("pseudoElements2svg",t),q("i2svg",t)):Promise.reject(new Error("Operation requires a DOM of some kind."))},watch:function(){var t=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{},a=t.autoReplaceSvgRoot;v.autoReplaceSvg===!1&&(v.autoReplaceSvg=!0),v.observeMutations=!0,di(function(){Pi({autoReplaceSvgRoot:a}),ae("watch",t)})}},Ci={icon:function(t){if(t===null)return null;if(ze(t)==="object"&&t.prefix&&t.iconName)return{prefix:t.prefix,iconName:ee(t.prefix,t.iconName)||t.iconName};if(Array.isArray(t)&&t.length===2){var a=t[1].indexOf("fa-")===0?t[1].slice(3):t[1],r=Ve(t[0]);return{prefix:r,iconName:ee(r,a)||a}}if(typeof t=="string"&&(t.indexOf("".concat(v.cssPrefix,"-"))>-1||t.match(Xs))){var n=He(t.split(" "),{skipLookups:!0});return{prefix:n.prefix||J(),iconName:ee(n.prefix,n.iconName)||n.iconName}}if(typeof t=="string"){var i=J();return{prefix:i,iconName:ee(i,t)||t}}}},F={noAuto:Ei,config:v,dom:_i,parse:Ci,library:Pr,findIconDefinition:bt,toHtml:Se},Pi=function(){var t=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{},a=t.autoReplaceSvgRoot,r=a===void 0?E:a;(Object.keys(R.styles).length>0||v.autoFetchSvg)&&V&&v.autoReplaceSvg&&F.dom.i2svg({node:r})};function Ge(e,t){return Object.defineProperty(e,"abstract",{get:t}),Object.defineProperty(e,"html",{get:function(){return e.abstract.map(function(r){return Se(r)})}}),Object.defineProperty(e,"node",{get:function(){if(V){var r=E.createElement("div");return r.innerHTML=e.html,r.children}}}),e}function Oi(e){var t=e.children,a=e.main,r=e.mask,n=e.attributes,i=e.styles,s=e.transform;if(Pt(s)&&a.found&&!r.found){var l=a.width,c=a.height,h={x:l/c/2,y:.5};n.style=Ye(m(m({},i),{},{"transform-origin":"".concat(h.x+s.x/16,"em ").concat(h.y+s.y/16,"em")}))}return[{tag:"svg",attributes:n,children:t}]}function Fi(e){var t=e.prefix,a=e.iconName,r=e.children,n=e.attributes,i=e.symbol,s=i===!0?"".concat(t,"-").concat(v.cssPrefix,"-").concat(a):i;return[{tag:"svg",attributes:{style:"display: none;"},children:[{tag:"symbol",attributes:m(m({},n),{},{id:s}),children:r}]}]}function Ti(e){var t=["aria-label","aria-labelledby","title","role"];return t.some(function(a){return a in e})}function Tt(e){var t=e.icons,a=t.main,r=t.mask,n=e.prefix,i=e.iconName,s=e.transform,l=e.symbol,c=e.maskId,h=e.extra,f=e.watchable,u=f===void 0?!1:f,p=r.found?r:a,g=p.width,w=p.height,y=[v.replacementClass,i?"".concat(v.cssPrefix,"-").concat(i):""].filter(function(b){return h.classes.indexOf(b)===-1}).filter(function(b){return b!==""||!!b}).concat(h.classes).join(" "),A={children:[],attributes:m(m({},h.attributes),{},{"data-prefix":n,"data-icon":i,class:y,role:h.attributes.role||"img",viewBox:"0 0 ".concat(g," ").concat(w)})};!Ti(h.attributes)&&!h.attributes["aria-hidden"]&&(A.attributes["aria-hidden"]="true"),u&&(A.attributes[te]="");var N=m(m({},A),{},{prefix:n,iconName:i,main:a,mask:r,maskId:c,transform:s,symbol:l,styles:m({},h.styles)}),k=r.found&&a.found?q("generateAbstractMask",N)||{children:[],attributes:{}}:q("generateAbstractIcon",N)||{children:[],attributes:{}},_=k.children,O=k.attributes;return N.children=_,N.attributes=O,l?Fi(N):Oi(N)}function pa(e){var t=e.content,a=e.width,r=e.height,n=e.transform,i=e.extra,s=e.watchable,l=s===void 0?!1:s,c=m(m({},i.attributes),{},{class:i.classes.join(" ")});l&&(c[te]="");var h=m({},i.styles);Pt(n)&&(h.transform=fi({transform:n,width:a,height:r}),h["-webkit-transform"]=h.transform);var f=Ye(h);f.length>0&&(c.style=f);var u=[];return u.push({tag:"span",attributes:c,children:[t]}),u}function $i(e){var t=e.content,a=e.extra,r=m(m({},a.attributes),{},{class:a.classes.join(" ")}),n=Ye(a.styles);n.length>0&&(r.style=n);var i=[];return i.push({tag:"span",attributes:r,children:[t]}),i}var st=R.styles;function yt(e){var t=e[0],a=e[1],r=e.slice(4),n=Be(r,1),i=n[0],s=null;return Array.isArray(i)?s={tag:"g",attributes:{class:"".concat(v.cssPrefix,"-").concat(at.GROUP)},children:[{tag:"path",attributes:{class:"".concat(v.cssPrefix,"-").concat(at.SECONDARY),fill:"currentColor",d:i[0]}},{tag:"path",attributes:{class:"".concat(v.cssPrefix,"-").concat(at.PRIMARY),fill:"currentColor",d:i[1]}}]}:s={tag:"path",attributes:{fill:"currentColor",d:i}},{found:!0,width:t,height:a,icon:s}}var Ri={found:!1,width:512,height:512};function Li(e,t){!mr&&!v.showMissingIcons&&e&&console.error('Icon with name "'.concat(e,'" and prefix "').concat(t,'" is missing.'))}function xt(e,t){var a=t;return t==="fa"&&v.styleDefault!==null&&(t=J()),new Promise(function(r,n){if(a==="fa"){var i=_r(e)||{};e=i.iconName||e,t=i.prefix||t}if(e&&t&&st[t]&&st[t][e]){var s=st[t][e];return r(yt(s))}Li(e,t),r(m(m({},Ri),{},{icon:v.showMissingIcons&&e?q("missingIconAbstract")||{}:{}}))})}var ga=function(){},wt=v.measurePerformance&&Te&&Te.mark&&Te.measure?Te:{mark:ga,measure:ga},me='FA "7.1.0"',Di=function(t){return wt.mark("".concat(me," ").concat(t," begins")),function(){return Or(t)}},Or=function(t){wt.mark("".concat(me," ").concat(t," ends")),wt.measure("".concat(me," ").concat(t),"".concat(me," ").concat(t," begins"),"".concat(me," ").concat(t," ends"))},$t={begin:Di,end:Or},Le=function(){};function va(e){var t=e.getAttribute?e.getAttribute(te):null;return typeof t=="string"}function Mi(e){var t=e.getAttribute?e.getAttribute(jt):null,a=e.getAttribute?e.getAttribute(Et):null;return t&&a}function zi(e){return e&&e.classList&&e.classList.contains&&e.classList.contains(v.replacementClass)}function Wi(){if(v.autoReplaceSvg===!0)return De.replace;var e=De[v.autoReplaceSvg];return e||De.replace}function Ui(e){return E.createElementNS("http://www.w3.org/2000/svg",e)}function Bi(e){return E.createElement(e)}function Fr(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},a=t.ceFn,r=a===void 0?e.tag==="svg"?Ui:Bi:a;if(typeof e=="string")return E.createTextNode(e);var n=r(e.tag);Object.keys(e.attributes||[]).forEach(function(s){n.setAttribute(s,e.attributes[s])});var i=e.children||[];return i.forEach(function(s){n.appendChild(Fr(s,{ceFn:r}))}),n}function Yi(e){var t=" ".concat(e.outerHTML," ");return t="".concat(t,"Font Awesome fontawesome.com "),t}var De={replace:function(t){var a=t[0];if(a.parentNode)if(t[1].forEach(function(n){a.parentNode.insertBefore(Fr(n),a)}),a.getAttribute(te)===null&&v.keepOriginalSource){var r=E.createComment(Yi(a));a.parentNode.replaceChild(r,a)}else a.remove()},nest:function(t){var a=t[0],r=t[1];if(~Ct(a).indexOf(v.replacementClass))return De.replace(t);var n=new RegExp("".concat(v.cssPrefix,"-.*"));if(delete r[0].attributes.id,r[0].attributes.class){var i=r[0].attributes.class.split(" ").reduce(function(l,c){return c===v.replacementClass||c.match(n)?l.toSvg.push(c):l.toNode.push(c),l},{toNode:[],toSvg:[]});r[0].attributes.class=i.toSvg.join(" "),i.toNode.length===0?a.removeAttribute("class"):a.setAttribute("class",i.toNode.join(" "))}var s=r.map(function(l){return Se(l)}).join(`
`);a.setAttribute(te,""),a.innerHTML=s}};function ba(e){e()}function Tr(e,t){var a=typeof t=="function"?t:Le;if(e.length===0)a();else{var r=ba;v.mutateApproach===Gs&&(r=G.requestAnimationFrame||ba),r(function(){var n=Wi(),i=$t.begin("mutate");e.map(n),i(),a()})}}var Rt=!1;function $r(){Rt=!0}function St(){Rt=!1}var Ue=null;function ya(e){if(ra&&v.observeMutations){var t=e.treeCallback,a=t===void 0?Le:t,r=e.nodeCallback,n=r===void 0?Le:r,i=e.pseudoElementsCallback,s=i===void 0?Le:i,l=e.observeMutationsRoot,c=l===void 0?E:l;Ue=new ra(function(h){if(!Rt){var f=J();ue(h).forEach(function(u){if(u.type==="childList"&&u.addedNodes.length>0&&!va(u.addedNodes[0])&&(v.searchPseudoElements&&s(u.target),a(u.target)),u.type==="attributes"&&u.target.parentNode&&v.searchPseudoElements&&s([u.target],!0),u.type==="attributes"&&va(u.target)&&~Zs.indexOf(u.attributeName))if(u.attributeName==="class"&&Mi(u.target)){var p=He(Ct(u.target)),g=p.prefix,w=p.iconName;u.target.setAttribute(jt,g||f),w&&u.target.setAttribute(Et,w)}else zi(u.target)&&n(u.target)})}}),V&&Ue.observe(c,{childList:!0,attributes:!0,characterData:!0,subtree:!0})}}function Vi(){Ue&&Ue.disconnect()}function Hi(e){var t=e.getAttribute("style"),a=[];return t&&(a=t.split(";").reduce(function(r,n){var i=n.split(":"),s=i[0],l=i.slice(1);return s&&l.length>0&&(r[s]=l.join(":").trim()),r},{})),a}function Gi(e){var t=e.getAttribute("data-prefix"),a=e.getAttribute("data-icon"),r=e.innerText!==void 0?e.innerText.trim():"",n=He(Ct(e));return n.prefix||(n.prefix=J()),t&&a&&(n.prefix=t,n.iconName=a),n.iconName&&n.prefix||(n.prefix&&r.length>0&&(n.iconName=vi(n.prefix,e.innerText)||Ft(n.prefix,wr(e.innerText))),!n.iconName&&v.autoFetchSvg&&e.firstChild&&e.firstChild.nodeType===Node.TEXT_NODE&&(n.iconName=e.firstChild.data)),n}function Ji(e){var t=ue(e.attributes).reduce(function(a,r){return a.name!=="class"&&a.name!=="style"&&(a[r.name]=r.value),a},{});return t}function qi(){return{iconName:null,prefix:null,transform:M,symbol:!1,mask:{iconName:null,prefix:null,rest:[]},maskId:null,extra:{classes:[],styles:{},attributes:{}}}}function xa(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{styleParser:!0},a=Gi(e),r=a.iconName,n=a.prefix,i=a.rest,s=Ji(e),l=vt("parseNodeAttributes",{},e),c=t.styleParser?Hi(e):[];return m({iconName:r,prefix:n,transform:M,mask:{iconName:null,prefix:null,rest:[]},maskId:null,symbol:!1,extra:{classes:i,styles:c,attributes:s}},l)}var Xi=R.styles;function Rr(e){var t=v.autoReplaceSvg==="nest"?xa(e,{styleParser:!1}):xa(e);return~t.extra.classes.indexOf(pr)?q("generateLayersText",e,t):q("generateSvgReplacementMutation",e,t)}function Ki(){return[].concat(L(or),L(lr))}function wa(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:null;if(!V)return Promise.resolve();var a=E.documentElement.classList,r=function(u){return a.add("".concat(ia,"-").concat(u))},n=function(u){return a.remove("".concat(ia,"-").concat(u))},i=v.autoFetchSvg?Ki():Ba.concat(Object.keys(Xi));i.includes("fa")||i.push("fa");var s=[".".concat(pr,":not([").concat(te,"])")].concat(i.map(function(f){return".".concat(f,":not([").concat(te,"])")})).join(", ");if(s.length===0)return Promise.resolve();var l=[];try{l=ue(e.querySelectorAll(s))}catch{}if(l.length>0)r("pending"),n("complete");else return Promise.resolve();var c=$t.begin("onTree"),h=l.reduce(function(f,u){try{var p=Rr(u);p&&f.push(p)}catch(g){mr||g.name==="MissingIcon"&&console.error(g)}return f},[]);return new Promise(function(f,u){Promise.all(h).then(function(p){Tr(p,function(){r("active"),r("complete"),n("pending"),typeof t=="function"&&t(),c(),f()})}).catch(function(p){c(),u(p)})})}function Qi(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:null;Rr(e).then(function(a){a&&Tr([a],t)})}function Zi(e){return function(t){var a=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},r=(t||{}).icon?t:bt(t||{}),n=a.mask;return n&&(n=(n||{}).icon?n:bt(n||{})),e(r,m(m({},a),{},{mask:n}))}}var eo=function(t){var a=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},r=a.transform,n=r===void 0?M:r,i=a.symbol,s=i===void 0?!1:i,l=a.mask,c=l===void 0?null:l,h=a.maskId,f=h===void 0?null:h,u=a.classes,p=u===void 0?[]:u,g=a.attributes,w=g===void 0?{}:g,y=a.styles,A=y===void 0?{}:y;if(t){var N=t.prefix,k=t.iconName,_=t.icon;return Ge(m({type:"icon"},t),function(){return ae("beforeDOMElementCreation",{iconDefinition:t,params:a}),Tt({icons:{main:yt(_),mask:c?yt(c.icon):{found:!1,width:null,height:null,icon:{}}},prefix:N,iconName:k,transform:m(m({},M),n),symbol:s,maskId:f,extra:{attributes:w,styles:A,classes:p}})})}},to={mixout:function(){return{icon:Zi(eo)}},hooks:function(){return{mutationObserverCallbacks:function(a){return a.treeCallback=wa,a.nodeCallback=Qi,a}}},provides:function(t){t.i2svg=function(a){var r=a.node,n=r===void 0?E:r,i=a.callback,s=i===void 0?function(){}:i;return wa(n,s)},t.generateSvgReplacementMutation=function(a,r){var n=r.iconName,i=r.prefix,s=r.transform,l=r.symbol,c=r.mask,h=r.maskId,f=r.extra;return new Promise(function(u,p){Promise.all([xt(n,i),c.iconName?xt(c.iconName,c.prefix):Promise.resolve({found:!1,width:512,height:512,icon:{}})]).then(function(g){var w=Be(g,2),y=w[0],A=w[1];u([a,Tt({icons:{main:y,mask:A},prefix:i,iconName:n,transform:s,symbol:l,maskId:h,extra:f,watchable:!0})])}).catch(p)})},t.generateAbstractIcon=function(a){var r=a.children,n=a.attributes,i=a.main,s=a.transform,l=a.styles,c=Ye(l);c.length>0&&(n.style=c);var h;return Pt(s)&&(h=q("generateAbstractTransformGrouping",{main:i,transform:s,containerWidth:i.width,iconWidth:i.width})),r.push(h||i.icon),{children:r,attributes:n}}}},ao={mixout:function(){return{layer:function(a){var r=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},n=r.classes,i=n===void 0?[]:n;return Ge({type:"layer"},function(){ae("beforeDOMElementCreation",{assembler:a,params:r});var s=[];return a(function(l){Array.isArray(l)?l.map(function(c){s=s.concat(c.abstract)}):s=s.concat(l.abstract)}),[{tag:"span",attributes:{class:["".concat(v.cssPrefix,"-layers")].concat(L(i)).join(" ")},children:s}]})}}}},ro={mixout:function(){return{counter:function(a){var r=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{};r.title;var n=r.classes,i=n===void 0?[]:n,s=r.attributes,l=s===void 0?{}:s,c=r.styles,h=c===void 0?{}:c;return Ge({type:"counter",content:a},function(){return ae("beforeDOMElementCreation",{content:a,params:r}),$i({content:a.toString(),extra:{attributes:l,styles:h,classes:["".concat(v.cssPrefix,"-layers-counter")].concat(L(i))}})})}}}},no={mixout:function(){return{text:function(a){var r=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},n=r.transform,i=n===void 0?M:n,s=r.classes,l=s===void 0?[]:s,c=r.attributes,h=c===void 0?{}:c,f=r.styles,u=f===void 0?{}:f;return Ge({type:"text",content:a},function(){return ae("beforeDOMElementCreation",{content:a,params:r}),pa({content:a,transform:m(m({},M),i),extra:{attributes:h,styles:u,classes:["".concat(v.cssPrefix,"-layers-text")].concat(L(l))}})})}}},provides:function(t){t.generateLayersText=function(a,r){var n=r.transform,i=r.extra,s=null,l=null;if(Wa){var c=parseInt(getComputedStyle(a).fontSize,10),h=a.getBoundingClientRect();s=h.width/c,l=h.height/c}return Promise.resolve([a,pa({content:a.innerHTML,width:s,height:l,transform:n,extra:i,watchable:!0})])}}},Lr=new RegExp('"',"ug"),Sa=[1105920,1112319],Na=m(m(m(m({},{FontAwesome:{normal:"fas",400:"fas"}}),zn),Vs),qn),Nt=Object.keys(Na).reduce(function(e,t){return e[t.toLowerCase()]=Na[t],e},{}),so=Object.keys(Nt).reduce(function(e,t){var a=Nt[t];return e[t]=a[900]||L(Object.entries(a))[0][1],e},{});function io(e){var t=e.replace(Lr,"");return wr(L(t)[0]||"")}function oo(e){var t=e.getPropertyValue("font-feature-settings").includes("ss01"),a=e.getPropertyValue("content"),r=a.replace(Lr,""),n=r.codePointAt(0),i=n>=Sa[0]&&n<=Sa[1],s=r.length===2?r[0]===r[1]:!1;return i||s||t}function lo(e,t){var a=e.replace(/^['"]|['"]$/g,"").toLowerCase(),r=parseInt(t),n=isNaN(r)?"normal":r;return(Nt[a]||{})[n]||so[a]}function ka(e,t){var a="".concat(Hs).concat(t.replace(":","-"));return new Promise(function(r,n){if(e.getAttribute(a)!==null)return r();var i=ue(e.children),s=i.filter(function(X){return X.getAttribute(dt)===t})[0],l=G.getComputedStyle(e,t),c=l.getPropertyValue("font-family"),h=c.match(Ks),f=l.getPropertyValue("font-weight"),u=l.getPropertyValue("content");if(s&&!h)return e.removeChild(s),r();if(h&&u!=="none"&&u!==""){var p=l.getPropertyValue("content"),g=lo(c,f),w=io(p),y=h[0].startsWith("FontAwesome"),A=oo(l),N=Ft(g,w),k=N;if(y){var _=bi(w);_.iconName&&_.prefix&&(N=_.iconName,g=_.prefix)}if(N&&!A&&(!s||s.getAttribute(jt)!==g||s.getAttribute(Et)!==k)){e.setAttribute(a,k),s&&e.removeChild(s);var O=qi(),b=O.extra;b.attributes[dt]=t,xt(N,g).then(function(X){var Je=Tt(m(m({},O),{},{icons:{main:X,mask:Cr()},prefix:g,iconName:k,extra:b,watchable:!0})),re=E.createElementNS("http://www.w3.org/2000/svg","svg");t==="::before"?e.insertBefore(re,e.firstChild):e.appendChild(re),re.outerHTML=Je.map(function(D){return Se(D)}).join(`
`),e.removeAttribute(a),r()}).catch(n)}else r()}else r()})}function fo(e){return Promise.all([ka(e,"::before"),ka(e,"::after")])}function co(e){return e.parentNode!==document.head&&!~Js.indexOf(e.tagName.toUpperCase())&&!e.getAttribute(dt)&&(!e.parentNode||e.parentNode.tagName!=="svg")}var uo=function(t){return!!t&&dr.some(function(a){return t.includes(a)})},mo=function(t){if(!t)return[];var a=new Set,r=t.split(/,(?![^()]*\))/).map(function(c){return c.trim()});r=r.flatMap(function(c){return c.includes("(")?c:c.split(",").map(function(h){return h.trim()})});var n=Re(r),i;try{for(n.s();!(i=n.n()).done;){var s=i.value;if(uo(s)){var l=dr.reduce(function(c,h){return c.replace(h,"")},s);l!==""&&l!=="*"&&a.add(l)}}}catch(c){n.e(c)}finally{n.f()}return a};function Aa(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:!1;if(V){var a;if(t)a=e;else if(v.searchPseudoElementsFullScan)a=e.querySelectorAll("*");else{var r=new Set,n=Re(document.styleSheets),i;try{for(n.s();!(i=n.n()).done;){var s=i.value;try{var l=Re(s.cssRules),c;try{for(l.s();!(c=l.n()).done;){var h=c.value,f=mo(h.selectorText),u=Re(f),p;try{for(u.s();!(p=u.n()).done;){var g=p.value;r.add(g)}}catch(y){u.e(y)}finally{u.f()}}}catch(y){l.e(y)}finally{l.f()}}catch(y){v.searchPseudoElementsWarnings&&console.warn("Font Awesome: cannot parse stylesheet: ".concat(s.href," (").concat(y.message,`)
If it declares any Font Awesome CSS pseudo-elements, they will not be rendered as SVG icons. Add crossorigin="anonymous" to the <link>, enable searchPseudoElementsFullScan for slower but more thorough DOM parsing, or suppress this warning by setting searchPseudoElementsWarnings to false.`))}}}catch(y){n.e(y)}finally{n.f()}if(!r.size)return;var w=Array.from(r).join(", ");try{a=e.querySelectorAll(w)}catch{}}return new Promise(function(y,A){var N=ue(a).filter(co).map(fo),k=$t.begin("searchPseudoElements");$r(),Promise.all(N).then(function(){k(),St(),y()}).catch(function(){k(),St(),A()})})}}var ho={hooks:function(){return{mutationObserverCallbacks:function(a){return a.pseudoElementsCallback=Aa,a}}},provides:function(t){t.pseudoElements2svg=function(a){var r=a.node,n=r===void 0?E:r;v.searchPseudoElements&&Aa(n)}}},Ia=!1,po={mixout:function(){return{dom:{unwatch:function(){$r(),Ia=!0}}}},hooks:function(){return{bootstrap:function(){ya(vt("mutationObserverCallbacks",{}))},noAuto:function(){Vi()},watch:function(a){var r=a.observeMutationsRoot;Ia?St():ya(vt("mutationObserverCallbacks",{observeMutationsRoot:r}))}}}},ja=function(t){var a={size:16,x:0,y:0,flipX:!1,flipY:!1,rotate:0};return t.toLowerCase().split(" ").reduce(function(r,n){var i=n.toLowerCase().split("-"),s=i[0],l=i.slice(1).join("-");if(s&&l==="h")return r.flipX=!0,r;if(s&&l==="v")return r.flipY=!0,r;if(l=parseFloat(l),isNaN(l))return r;switch(s){case"grow":r.size=r.size+l;break;case"shrink":r.size=r.size-l;break;case"left":r.x=r.x-l;break;case"right":r.x=r.x+l;break;case"up":r.y=r.y-l;break;case"down":r.y=r.y+l;break;case"rotate":r.rotate=r.rotate+l;break}return r},a)},go={mixout:function(){return{parse:{transform:function(a){return ja(a)}}}},hooks:function(){return{parseNodeAttributes:function(a,r){var n=r.getAttribute("data-fa-transform");return n&&(a.transform=ja(n)),a}}},provides:function(t){t.generateAbstractTransformGrouping=function(a){var r=a.main,n=a.transform,i=a.containerWidth,s=a.iconWidth,l={transform:"translate(".concat(i/2," 256)")},c="translate(".concat(n.x*32,", ").concat(n.y*32,") "),h="scale(".concat(n.size/16*(n.flipX?-1:1),", ").concat(n.size/16*(n.flipY?-1:1),") "),f="rotate(".concat(n.rotate," 0 0)"),u={transform:"".concat(c," ").concat(h," ").concat(f)},p={transform:"translate(".concat(s/2*-1," -256)")},g={outer:l,inner:u,path:p};return{tag:"g",attributes:m({},g.outer),children:[{tag:"g",attributes:m({},g.inner),children:[{tag:r.icon.tag,children:r.icon.children,attributes:m(m({},r.icon.attributes),g.path)}]}]}}}},it={x:0,y:0,width:"100%",height:"100%"};function Ea(e){var t=arguments.length>1&&arguments[1]!==void 0?arguments[1]:!0;return e.attributes&&(e.attributes.fill||t)&&(e.attributes.fill="black"),e}function vo(e){return e.tag==="g"?e.children:[e]}var bo={hooks:function(){return{parseNodeAttributes:function(a,r){var n=r.getAttribute("data-fa-mask"),i=n?He(n.split(" ").map(function(s){return s.trim()})):Cr();return i.prefix||(i.prefix=J()),a.mask=i,a.maskId=r.getAttribute("data-fa-mask-id"),a}}},provides:function(t){t.generateAbstractMask=function(a){var r=a.children,n=a.attributes,i=a.main,s=a.mask,l=a.maskId,c=a.transform,h=i.width,f=i.icon,u=s.width,p=s.icon,g=li({transform:c,containerWidth:u,iconWidth:h}),w={tag:"rect",attributes:m(m({},it),{},{fill:"white"})},y=f.children?{children:f.children.map(Ea)}:{},A={tag:"g",attributes:m({},g.inner),children:[Ea(m({tag:f.tag,attributes:m(m({},f.attributes),g.path)},y))]},N={tag:"g",attributes:m({},g.outer),children:[A]},k="mask-".concat(l||la()),_="clip-".concat(l||la()),O={tag:"mask",attributes:m(m({},it),{},{id:k,maskUnits:"userSpaceOnUse",maskContentUnits:"userSpaceOnUse"}),children:[w,N]},b={tag:"defs",children:[{tag:"clipPath",attributes:{id:_},children:vo(p)},O]};return r.push(b,{tag:"rect",attributes:m({fill:"currentColor","clip-path":"url(#".concat(_,")"),mask:"url(#".concat(k,")")},it)}),{children:r,attributes:n}}}},yo={provides:function(t){var a=!1;G.matchMedia&&(a=G.matchMedia("(prefers-reduced-motion: reduce)").matches),t.missingIconAbstract=function(){var r=[],n={fill:"currentColor"},i={attributeType:"XML",repeatCount:"indefinite",dur:"2s"};r.push({tag:"path",attributes:m(m({},n),{},{d:"M156.5,447.7l-12.6,29.5c-18.7-9.5-35.9-21.2-51.5-34.9l22.7-22.7C127.6,430.5,141.5,440,156.5,447.7z M40.6,272H8.5 c1.4,21.2,5.4,41.7,11.7,61.1L50,321.2C45.1,305.5,41.8,289,40.6,272z M40.6,240c1.4-18.8,5.2-37,11.1-54.1l-29.5-12.6 C14.7,194.3,10,216.7,8.5,240H40.6z M64.3,156.5c7.8-14.9,17.2-28.8,28.1-41.5L69.7,92.3c-13.7,15.6-25.5,32.8-34.9,51.5 L64.3,156.5z M397,419.6c-13.9,12-29.4,22.3-46.1,30.4l11.9,29.8c20.7-9.9,39.8-22.6,56.9-37.6L397,419.6z M115,92.4 c13.9-12,29.4-22.3,46.1-30.4l-11.9-29.8c-20.7,9.9-39.8,22.6-56.8,37.6L115,92.4z M447.7,355.5c-7.8,14.9-17.2,28.8-28.1,41.5 l22.7,22.7c13.7-15.6,25.5-32.9,34.9-51.5L447.7,355.5z M471.4,272c-1.4,18.8-5.2,37-11.1,54.1l29.5,12.6 c7.5-21.1,12.2-43.5,13.6-66.8H471.4z M321.2,462c-15.7,5-32.2,8.2-49.2,9.4v32.1c21.2-1.4,41.7-5.4,61.1-11.7L321.2,462z M240,471.4c-18.8-1.4-37-5.2-54.1-11.1l-12.6,29.5c21.1,7.5,43.5,12.2,66.8,13.6V471.4z M462,190.8c5,15.7,8.2,32.2,9.4,49.2h32.1 c-1.4-21.2-5.4-41.7-11.7-61.1L462,190.8z M92.4,397c-12-13.9-22.3-29.4-30.4-46.1l-29.8,11.9c9.9,20.7,22.6,39.8,37.6,56.9 L92.4,397z M272,40.6c18.8,1.4,36.9,5.2,54.1,11.1l12.6-29.5C317.7,14.7,295.3,10,272,8.5V40.6z M190.8,50 c15.7-5,32.2-8.2,49.2-9.4V8.5c-21.2,1.4-41.7,5.4-61.1,11.7L190.8,50z M442.3,92.3L419.6,115c12,13.9,22.3,29.4,30.5,46.1 l29.8-11.9C470,128.5,457.3,109.4,442.3,92.3z M397,92.4l22.7-22.7c-15.6-13.7-32.8-25.5-51.5-34.9l-12.6,29.5 C370.4,72.1,384.4,81.5,397,92.4z"})});var s=m(m({},i),{},{attributeName:"opacity"}),l={tag:"circle",attributes:m(m({},n),{},{cx:"256",cy:"364",r:"28"}),children:[]};return a||l.children.push({tag:"animate",attributes:m(m({},i),{},{attributeName:"r",values:"28;14;28;28;14;28;"})},{tag:"animate",attributes:m(m({},s),{},{values:"1;0;1;1;0;1;"})}),r.push(l),r.push({tag:"path",attributes:m(m({},n),{},{opacity:"1",d:"M263.7,312h-16c-6.6,0-12-5.4-12-12c0-71,77.4-63.9,77.4-107.8c0-20-17.8-40.2-57.4-40.2c-29.1,0-44.3,9.6-59.2,28.7 c-3.9,5-11.1,6-16.2,2.4l-13.1-9.2c-5.6-3.9-6.9-11.8-2.6-17.2c21.2-27.2,46.4-44.7,91.2-44.7c52.3,0,97.4,29.8,97.4,80.2 c0,67.6-77.4,63.5-77.4,107.8C275.7,306.6,270.3,312,263.7,312z"}),children:a?[]:[{tag:"animate",attributes:m(m({},s),{},{values:"1;0;0;0;0;1;"})}]}),a||r.push({tag:"path",attributes:m(m({},n),{},{opacity:"0",d:"M232.5,134.5l7,168c0.3,6.4,5.6,11.5,12,11.5h9c6.4,0,11.7-5.1,12-11.5l7-168c0.3-6.8-5.2-12.5-12-12.5h-23 C237.7,122,232.2,127.7,232.5,134.5z"}),children:[{tag:"animate",attributes:m(m({},s),{},{values:"0;0;1;1;0;0;"})}]}),{tag:"g",attributes:{class:"missing"},children:r}}}},xo={hooks:function(){return{parseNodeAttributes:function(a,r){var n=r.getAttribute("data-fa-symbol"),i=n===null?!1:n===""?!0:n;return a.symbol=i,a}}}},wo=[ui,to,ao,ro,no,ho,po,go,bo,yo,xo];ji(wo,{mixoutsTo:F});F.noAuto;var ye=F.config;F.library;F.dom;var Dr=F.parse;F.findIconDefinition;F.toHtml;var So=F.icon;F.layer;F.text;F.counter;function No(e){return e=e-0,e===e}function Mr(e){return No(e)?e:(e=e.replace(/[_-]+(.)?/g,(t,a)=>a?a.toUpperCase():""),e.charAt(0).toLowerCase()+e.slice(1))}function ko(e){return e.charAt(0).toUpperCase()+e.slice(1)}var oe=new Map,Ao=1e3;function Io(e){if(oe.has(e))return oe.get(e);const t={};let a=0;const r=e.length;for(;a<r;){const n=e.indexOf(";",a),i=n===-1?r:n,s=e.slice(a,i).trim();if(s){const l=s.indexOf(":");if(l>0){const c=s.slice(0,l).trim(),h=s.slice(l+1).trim();if(c&&h){const f=Mr(c);t[f.startsWith("webkit")?ko(f):f]=h}}}a=i+1}if(oe.size===Ao){const n=oe.keys().next().value;n&&oe.delete(n)}return oe.set(e,t),t}function zr(e,t,a={}){if(typeof t=="string")return t;const r=(t.children||[]).map(f=>zr(e,f)),n=t.attributes||{},i={};for(const[f,u]of Object.entries(n))switch(!0){case f==="class":{i.className=u;break}case f==="style":{i.style=Io(String(u));break}case f.startsWith("aria-"):case f.startsWith("data-"):{i[f.toLowerCase()]=u;break}default:i[Mr(f)]=u}const{style:s,role:l,"aria-label":c,...h}=a;return s&&(i.style=i.style?{...i.style,...s}:s),l&&(i.role=l),c&&(i["aria-label"]=c,i["aria-hidden"]="false"),e(t.tag,{...h,...i},...r)}var jo=zr.bind(null,Ra.createElement),_a=(e,t)=>{const a=j.useId();return e||(t?a:void 0)},Eo=class{constructor(e="react-fontawesome"){this.enabled=!1;let t=!1;try{t=typeof process<"u"&&!1}catch{}this.scope=e,this.enabled=t}log(...e){this.enabled&&console.log(`[${this.scope}]`,...e)}warn(...e){this.enabled&&console.warn(`[${this.scope}]`,...e)}error(...e){this.enabled&&console.error(`[${this.scope}]`,...e)}},_o="searchPseudoElementsFullScan"in ye?"7.0.0":"6.0.0",Co=Number.parseInt(_o)>=7,ve="fa",W={beat:"fa-beat",fade:"fa-fade",beatFade:"fa-beat-fade",bounce:"fa-bounce",shake:"fa-shake",spin:"fa-spin",spinPulse:"fa-spin-pulse",spinReverse:"fa-spin-reverse",pulse:"fa-pulse"},Po={left:"fa-pull-left",right:"fa-pull-right"},Oo={90:"fa-rotate-90",180:"fa-rotate-180",270:"fa-rotate-270"},Fo={"2xs":"fa-2xs",xs:"fa-xs",sm:"fa-sm",lg:"fa-lg",xl:"fa-xl","2xl":"fa-2xl","1x":"fa-1x","2x":"fa-2x","3x":"fa-3x","4x":"fa-4x","5x":"fa-5x","6x":"fa-6x","7x":"fa-7x","8x":"fa-8x","9x":"fa-9x","10x":"fa-10x"},U={border:"fa-border",fixedWidth:"fa-fw",flip:"fa-flip",flipHorizontal:"fa-flip-horizontal",flipVertical:"fa-flip-vertical",inverse:"fa-inverse",rotateBy:"fa-rotate-by",swapOpacity:"fa-swap-opacity",widthAuto:"fa-width-auto"};function To(e){const t=ye.cssPrefix||ye.familyPrefix||ve;return t===ve?e:e.replace(new RegExp(String.raw`(?<=^|\s)${ve}-`,"g"),`${t}-`)}function $o(e){const{beat:t,fade:a,beatFade:r,bounce:n,shake:i,spin:s,spinPulse:l,spinReverse:c,pulse:h,fixedWidth:f,inverse:u,border:p,flip:g,size:w,rotation:y,pull:A,swapOpacity:N,rotateBy:k,widthAuto:_,className:O}=e,b=[];return O&&b.push(...O.split(" ")),t&&b.push(W.beat),a&&b.push(W.fade),r&&b.push(W.beatFade),n&&b.push(W.bounce),i&&b.push(W.shake),s&&b.push(W.spin),c&&b.push(W.spinReverse),l&&b.push(W.spinPulse),h&&b.push(W.pulse),f&&b.push(U.fixedWidth),u&&b.push(U.inverse),p&&b.push(U.border),g===!0&&b.push(U.flip),(g==="horizontal"||g==="both")&&b.push(U.flipHorizontal),(g==="vertical"||g==="both")&&b.push(U.flipVertical),w!=null&&b.push(Fo[w]),y!=null&&y!==0&&b.push(Oo[y]),A!=null&&b.push(Po[A]),N&&b.push(U.swapOpacity),Co?(k&&b.push(U.rotateBy),_&&b.push(U.widthAuto),(ye.cssPrefix||ye.familyPrefix||ve)===ve?b:b.map(To)):b}var Ro=e=>typeof e=="object"&&"icon"in e&&!!e.icon;function Ca(e){if(e)return Ro(e)?e:Dr.icon(e)}function Lo(e){return Object.keys(e)}var Pa=new Eo("FontAwesomeIcon"),Wr={border:!1,className:"",mask:void 0,maskId:void 0,fixedWidth:!1,inverse:!1,flip:!1,icon:void 0,listItem:!1,pull:void 0,pulse:!1,rotation:void 0,rotateBy:!1,size:void 0,spin:!1,spinPulse:!1,spinReverse:!1,beat:!1,fade:!1,beatFade:!1,bounce:!1,shake:!1,symbol:!1,title:"",titleId:void 0,transform:void 0,swapOpacity:!1,widthAuto:!1},Do=new Set(Object.keys(Wr)),Me=Ra.forwardRef((e,t)=>{const a={...Wr,...e},{icon:r,mask:n,symbol:i,title:s,titleId:l,maskId:c,transform:h}=a,f=_a(c,!!n),u=_a(l,!!s),p=Ca(r);if(!p)return Pa.error("Icon lookup is undefined",r),null;const g=$o(a),w=typeof h=="string"?Dr.transform(h):h,y=Ca(n),A=So(p,{...g.length>0&&{classes:g},...w&&{transform:w},...y&&{mask:y},symbol:i,title:s,titleId:u,maskId:f});if(!A)return Pa.error("Could not find icon",p),null;const{abstract:N}=A,k={ref:t};for(const _ of Lo(a))Do.has(_)||(k[_]=a[_]);return jo(N[0],k)});Me.displayName="FontAwesomeIcon";var Oa={prefix:"fas",iconName:"xmark",icon:[384,512,[128473,10005,10006,10060,215,"close","multiply","remove","times"],"f00d","M55.1 73.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L147.2 256 9.9 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192.5 301.3 329.9 438.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.8 256 375.1 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192.5 210.7 55.1 73.4z"]},Mo={prefix:"fas",iconName:"bars",icon:[448,512,["navicon"],"f0c9","M0 96C0 78.3 14.3 64 32 64l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 128C14.3 128 0 113.7 0 96zM0 256c0-17.7 14.3-32 32-32l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 288c-17.7 0-32-14.3-32-32zM448 416c0 17.7-14.3 32-32 32L32 448c-17.7 0-32-14.3-32-32s14.3-32 32-32l384 0c17.7 0 32 14.3 32 32z"]};const Fa="/assets/logo-nnit-Cszh9W8L.svg",Ta=[{label:"Dashboard",path:"/dashboard"},{label:"Leads",path:"/leads"},{label:"Follow-up Mgmt",path:"/followup-management"},{label:"Customers",path:"/customer"},{label:"Accounts",path:"/accounts"},{label:"Quotes",path:"/quotation"},{label:"Invoices",path:"/invoice"},{label:"Parking Products",path:"/parking-products"},{label:"Terms & Conditions",path:"/terms-conditions"},{label:"AMC",path:"/amc"},{label:"Inventory Dashboard",path:"/inventory/dashboard"},{label:"Inventory Products",path:"/inventory/products"},{label:"Inventory Categories",path:"/inventory/categories"},{label:"Inventory Warehouses",path:"/inventory/warehouses"},{label:"Purchase Orders",path:"/inventory/purchase-orders"},{label:"Goods Receipt Note (GRN)",path:"/inventory/grn"},{label:"Material Requisition (MR)",path:"/inventory/material-requisitions"},{label:"Delivery Challan (DC)",path:"/inventory/delivery-challan"},{label:"Stock Summary",path:"/inventory/stock-summary"},{label:"BOM (Bill of Materials)",path:"/inventory/bom"},{label:"Create BOM",path:"/inventory/bom/create"},{label:"Inventory Valuation Report",path:"/inventory/reports/valuation"}];function zo(e){if(!e)return"Just now";const t=Math.floor((Date.now()-new Date(e))/1e3);return isNaN(t)||t<60?"Just now":t<3600?`${Math.floor(t/60)}m ago`:t<86400?`${Math.floor(t/3600)}h ago`:`${Math.floor(t/86400)}d ago`}function ot(e){if(!e)return"";const t=new Date(e);return isNaN(t.getTime())?e:t.toISOString().split("T")[0]}function Wo(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";let t="Pass@";for(let a=0;a<6;a++)t+=e.charAt(Math.floor(Math.random()*e.length));return t}function T(){const e=localStorage.getItem("access")||localStorage.getItem("access_token")||"";return{id:localStorage.getItem("user_id")||"",email:localStorage.getItem("user_email")||"",mobileNo:localStorage.getItem("user_mobile")||"",name:localStorage.getItem("user_name")||"",role:(localStorage.getItem("user_role")||"").trim().toLowerCase(),isSuperuser:localStorage.getItem("user_is_superuser")==="true",hasToken:!!e}}function kt(e){if(!e)return!1;const t=(e.role||"").trim().toLowerCase();return!!(e.isSuperuser||t==="admin"||t==="superadmin"||t==="super admin")}function $a(e,t,a,r){return e?t&&e.id&&String(t)===String(e.id)||a&&e.email&&a.trim().toLowerCase()===e.email.trim().toLowerCase()?!0:!t&&!a&&r&&e.name?r.trim().toLowerCase()===e.name.trim().toLowerCase():!1:!1}function Uo(e=[],t=[],a=T()){if(!a?.hasToken)return[];const r=new Date;r.setHours(0,0,0,0);const n=[],i=(a.role||"").toLowerCase(),s=kt(a),l=!s&&i.includes("designer"),c=!s&&(i.includes("technician")||i==="tech");try{JSON.parse(localStorage.getItem("nnit_password_reset_requests")||"[]").forEach(u=>{const p=u.employeeEmail||"",g=u.employeeName||(p.includes("@")?p.split("@")[0]:"Staff");u.status==="pending"&&s?n.push({id:`pwd-${u.id}`,reqId:u.id,type:"password_reset",category:"requests",badge:"PASSWORD REQUEST",title:"Password Change Requested",body:`Staff member ${g}${p?` (${p})`:""} has requested a password change.`,employeeEmail:p,employeeName:g,time:u.requestDate||new Date().toISOString(),path:"/accounts",actionType:"change_password"}):u.status==="completed"&&a.email&&p.toLowerCase()===a.email.toLowerCase()&&n.push({id:`pwd-done-${u.id}`,type:"password_completed",category:"requests",badge:"PASSWORD UPDATED",title:"Your Password Was Reset by Admin",body:`Your password reset request (${p}) has been completed by Administrator.`,time:u.completedDate||u.resetDate||new Date().toISOString(),path:"/profile",actionType:"mark_read"})})}catch(f){console.error("Password reset notification parse error",f)}try{JSON.parse(localStorage.getItem("nnit_design_requests")||"[]").forEach(u=>{if(u.status==="pending_drawing"||u.status==="revision_requested"){const g=!!!(u.assignedDesignerId||u.assignedDesignerEmail)||$a(a,u.assignedDesignerId,u.assignedDesignerEmail,u.assignedDesignerName);(s||l&&g)&&n.push({id:`design-sent-${u.id}-v${u.current_version||1}`,type:"design_sent",category:"requests",badge:u.status==="revision_requested"?"REVISION REQUEST":"DESIGN REQUEST",title:u.status==="revision_requested"?"Design Revision Requested":"New Design Request Sent",body:`${u.customerName||"Customer"} — Sent by ${u.salesPersonName||"Sales Person"}`,time:u.revisionRequestedDate||u.sentDate||new Date().toISOString(),path:"/designer-leads",actionType:"view"})}if(u.status==="drawing_completed"||u.status==="attached_to_quotation"){const p=$a(a,u.created_by_id||u.userId,u.salesPersonEmail,u.salesPersonName);(s||!l&&!c&&p)&&n.push({id:`design-done-${u.id}-v${u.current_version||1}`,type:"design_completed",category:"quotations",badge:"VERSION",title:"Design Drawing Ready",body:`${u.customerName||"Project"} updated with ${u.drawingTitle||"new CAD drawing"}.`,time:u.completedDate||u.sentDate||new Date().toISOString(),path:"/design-drawings",actionType:"mark_read"})}})}catch(f){console.error("Design notifications parse error",f)}(e||[]).forEach(f=>{const u=f.assign_to,p=f.assign_to_details?.email||"",g=f.creatd_by,w=f.creatd_by_details?.email||"",y=u&&a.id&&String(u)===String(a.id)||p&&a.email&&p.toLowerCase()===a.email.toLowerCase(),A=!u&&(g&&a.id&&String(g)===String(a.id)||w&&a.email&&w.toLowerCase()===a.email.toLowerCase());if(!s){if(l||c){if(!y)return}else if(!y&&!A)return}const N=f.customer_name||f.name||"Customer",k=s&&(f.assign_to_details?.full_name||f.assign_to_details?.email)?` • Assigned: ${f.assign_to_details.full_name||f.assign_to_details.email}`:"",_=new Date(f.created_at||f.date);isNaN(_.getTime())||(_.setHours(0,0,0,0),_.getTime()===r.getTime()&&n.push({id:`new-${f.id}`,type:"new_lead",category:"leads",badge:"NEW LEAD",title:"New Lead Received",body:`${N} — ${f.lead_source||"Web Inquiry"}${k}`,time:f.created_at||f.date,path:"/leads",actionType:"mark_read"})),f.is_converted&&f.converted_at&&n.push({id:`conv-${f.id}`,type:"converted",category:"leads",badge:"CONVERTED",title:"Lead Converted to Customer",body:`${N} has been successfully converted.${k}`,time:f.converted_at,path:"/customer",actionType:"mark_read"});const O=["closed","close_win","close_loss","closed_win","closed_loss"].includes((f.status||"").toLowerCase());if(f.followup_date&&!O){const b=new Date(f.followup_date);isNaN(b.getTime())||(b.setHours(0,0,0,0),b<r?n.push({id:`over-${f.id}`,type:"overdue",category:"followups",badge:"OVERDUE",title:"Overdue Follow-up Required",body:`Follow-up with ${N} was due on ${ot(f.followup_date)}.${k}`,time:f.followup_date,path:"/leads",actionType:"mark_read"}):b.getTime()===r.getTime()&&n.push({id:`today-${f.id}`,type:"today_followup",category:"followups",badge:"FOLLOW-UP",title:"Today's Follow-up Scheduled",body:`Follow-up scheduled today with ${N}.${k}`,time:f.followup_date,path:"/leads",actionType:"mark_read"}))}}),(t||[]).forEach(f=>{const u=(f.status||"").toLowerCase();if(u==="completed"||u==="cancelled")return;const p=f.assigned_technician_details,g=!!(p&&(p.email&&a.email&&p.email.toLowerCase()===a.email.toLowerCase()||p.phone&&a.mobileNo&&p.phone===a.mobileNo||!p.email&&p.name&&a.name&&p.name.toLowerCase()===a.name.toLowerCase()));if(!s&&!(c&&g))return;const w=f.customer_details?.name||f.customer_details?.company_name||"Customer",y=f.service_id||`SRV-${f.id}`,A=s&&p?.name?` • Tech: ${p.name}`:s?" • Unassigned":"",N=c?"/technician-work-list":"/services",k=f.scheduled_date?new Date(f.scheduled_date):null;if(k&&!isNaN(k.getTime())){if(k.setHours(0,0,0,0),k<r){n.push({id:`srv-over-${f.id}`,type:"service_overdue",category:"services",badge:"SERVICE OVERDUE",title:`Overdue Service: ${y}`,body:`${f.title||"Service Visit"} for ${w} (Due ${ot(f.scheduled_date)})${A}`,time:f.scheduled_date,path:N,actionType:"mark_read"});return}if(k.getTime()===r.getTime()){n.push({id:`srv-today-${f.id}`,type:"service_due",category:"services",badge:"SERVICE TODAY",title:`Service Scheduled Today: ${y}`,body:`${f.title||"Service Visit"} for ${w}${A}`,time:f.scheduled_date,path:N,actionType:"mark_read"});return}}c&&g?n.push({id:`srv-assigned-${f.id}`,type:"service_assigned",category:"services",badge:"ASSIGNED JOB",title:`Assigned Service: ${y}`,body:`${f.title||"Service Visit"} for ${w}${f.scheduled_date?` on ${ot(f.scheduled_date)}`:""}`,time:f.assigned_at||f.updated_at||f.created_at||new Date().toISOString(),path:N,actionType:"mark_read"}):s&&u==="unassigned"&&n.push({id:`srv-unassigned-${f.id}`,type:"service_due",category:"services",badge:"UNASSIGNED SERVICE",title:`Technician Needed: ${y}`,body:`${f.title||"Service Visit"} for ${w} is awaiting technician assignment.`,time:f.created_at||new Date().toISOString(),path:N,actionType:"mark_read"})});const h=new Map;return n.forEach(f=>h.set(f.id,f)),Array.from(h.values()).sort((f,u)=>new Date(u.time)-new Date(f.time))}function Bo({type:e}){switch(e){case"password_reset":return o.jsx("div",{className:"w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center shrink-0 shadow-xs",children:o.jsx(lt,{className:"w-5 h-5"})});case"version_update":case"design_completed":return o.jsx("div",{className:"w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-600 flex items-center justify-center shrink-0 shadow-xs",children:o.jsx(he,{className:"w-5 h-5"})});case"overdue":case"service_overdue":return o.jsx("div",{className:"w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center shrink-0 shadow-xs",children:o.jsx(rn,{className:"w-5 h-5"})});case"today_followup":case"new_lead":case"design_sent":case"service_due":case"service_assigned":return o.jsx("div",{className:"w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 flex items-center justify-center shrink-0 shadow-xs",children:o.jsx(an,{className:"w-5 h-5"})});case"converted":case"password_completed":return o.jsx("div",{className:"w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center shrink-0 shadow-xs",children:o.jsx(tn,{className:"w-5 h-5"})});default:return o.jsx("div",{className:"w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-600 flex items-center justify-center shrink-0 shadow-xs",children:o.jsx(he,{className:"w-5 h-5"})})}}const Ko=({onMenuClick:e})=>{const t=qr(),a=Xr(),r=j.useRef(null),n=j.useRef(null),[i,s]=j.useState(()=>T()),[l,c]=j.useState(()=>!!localStorage.getItem("access")),[h,f]=j.useState(!1),[u,p]=j.useState(""),[g,w]=j.useState([]),[y,A]=j.useState(!1),[N,k]=j.useState([]),[_,O]=j.useState(!1),[b,X]=j.useState("all"),[Je,re]=j.useState(!1),[D,Ne]=j.useState(null),[ke,qe]=j.useState("Pass@FQBFds"),[Lt,Dt]=j.useState(!1),Mt=i.id||i.email||"guest",Ae=`notif_read_${Mt}`,Ie=`notif_deleted_${Mt}`,[je,Ee]=j.useState(()=>{try{return new Set(JSON.parse(localStorage.getItem(`notif_read_${T().id||T().email||"guest"}`)||"[]"))}catch{return new Set}}),[Xe,_e]=j.useState(()=>{try{return new Set(JSON.parse(localStorage.getItem(`notif_deleted_${T().id||T().email||"guest"}`)||"[]"))}catch{return new Set}});j.useEffect(()=>{try{Ee(new Set(JSON.parse(localStorage.getItem(Ae)||"[]"))),_e(new Set(JSON.parse(localStorage.getItem(Ie)||"[]")))}catch{Ee(new Set),_e(new Set)}X("all")},[Ae,Ie]);const zt=j.useCallback(()=>{c(!1),k([]),s(T()),Kr(!0)},[]),Ce=j.useCallback(async()=>{const d=localStorage.getItem("access");if(!d){c(!1),s(T());return}c(!0);const I="https://chronolms.com";try{const S=await fetch(`${I.replace(/\/$/,"")}/auth/me/`,{headers:{Authorization:`Bearer ${d}`}});if(S.ok){const C=await S.json(),K=(C.role?.name||(C.is_superuser?"admin":"")).trim(),se=`${C.first_name||""} ${C.last_name||""}`.trim()||C.email||"";C.id&&localStorage.setItem("user_id",String(C.id)),C.email&&localStorage.setItem("user_email",C.email),C.mobile_no&&localStorage.setItem("user_mobile",C.mobile_no),K&&localStorage.setItem("user_role",K),se&&localStorage.setItem("user_name",se),localStorage.setItem("user_is_superuser",C.is_superuser?"true":"false"),c(!0),s(T())}else S.status===401&&c(!1)}catch{s(T())}},[]);j.useEffect(()=>{["/login","/register"].includes(a.pathname)||Ce()},[a.pathname,Ce]);const $=j.useCallback(async()=>{const d=T(),I=localStorage.getItem("access"),S="https://chronolms.com".replace(/\/$/,"");if(!I||!d.hasToken){k([]);return}const C=kt(d),K=(d.role||"").toLowerCase(),se=!C&&K.includes("designer"),Q=!C&&(K.includes("technician")||K==="tech");let Ht=[],Gt=[];const Pe=[];S&&(C||!se&&!Q)&&Pe.push(fetch(`${S}/lead/lead/?page_size=500`,{headers:{Authorization:`Bearer ${I}`}}).then(async z=>{if(!z.ok)return[];const Z=await z.json();return Array.isArray(Z)?Z:Z?.results||[]}).catch(()=>[]).then(z=>{Ht=z})),S&&(C||Q)&&Pe.push(fetch(`${S}/api/services/service-requests/?include_all=true&page_size=200`,{headers:{Authorization:`Bearer ${I}`}}).then(async z=>{if(!z.ok)return[];const Z=await z.json();return Array.isArray(Z)?Z:Z?.results||[]}).catch(()=>[]).then(z=>{Gt=z})),Pe.length>0&&await Promise.allSettled(Pe),k(Uo(Ht,Gt,d))},[]);j.useEffect(()=>{$();const d=()=>{s(T()),Ce().finally(()=>$())};window.addEventListener("authChange",d),window.addEventListener("passwordResetRequested",$),window.addEventListener("designRequestUpdated",$),window.addEventListener("storage",$);const I=setInterval($,1e4);return()=>{clearInterval(I),window.removeEventListener("authChange",d),window.removeEventListener("passwordResetRequested",$),window.removeEventListener("designRequestUpdated",$),window.removeEventListener("storage",$)}},[$,Ce]);const Ur=async()=>{re(!0),await $(),setTimeout(()=>re(!1),500)},Ke=(d,I)=>{I&&I.stopPropagation();const S=new Set([...je,d]);Ee(S),localStorage.setItem(Ae,JSON.stringify([...S]))},Br=()=>{const d=new Set([...je,...N.map(I=>I.id)]);Ee(d),localStorage.setItem(Ae,JSON.stringify([...d]))},Yr=(d,I)=>{I&&I.stopPropagation();const S=new Set([...Xe,d]);_e(S),localStorage.setItem(Ie,JSON.stringify([...S]))},Vr=()=>{const d=de.map(S=>S.id),I=new Set([...Xe,...d]);_e(I),localStorage.setItem(Ie,JSON.stringify([...I]))},Wt=(d,I)=>{I&&I.stopPropagation(),Ke(d.id),d.actionType==="change_password"||d.type==="password_reset"?(qe("Pass@FQBFds"),Ne({id:d.reqId||d.id,notifId:d.id,email:d.employeeEmail||"",name:d.employeeName||"Staff Member"})):(O(!1),d.path&&t(d.path))},Hr=async()=>{if(!D||!ke.trim()){Ze.fire("Required","Please enter or generate a new password.","warning");return}Dt(!0);try{const d=D.email,I=D.id,S="https://chronolms.com".replace(/\/$/,""),C=localStorage.getItem("access");S&&C&&await fetch(`${S}/auth/admin-reset-password/`,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${C}`},body:JSON.stringify({email:d,new_password:ke})}).catch(()=>null);const se=JSON.parse(localStorage.getItem("nnit_password_reset_requests")||"[]").map(Q=>Q.id===I||Q.employeeEmail===d?{...Q,status:"completed",resetDate:new Date().toISOString()}:Q);localStorage.setItem("nnit_password_reset_requests",JSON.stringify(se)),D.notifId&&Ke(D.notifId),window.dispatchEvent(new Event("storage")),window.dispatchEvent(new Event("passwordResetRequested")),Ne(null),Ze.fire({icon:"success",title:"Password Reset Successfully!",html:`
          <div style="text-align: left; font-size: 13px;">
            <p>New password set for <b>${d}</b>:</p>
            <div style="background: #EEF2FF; color: #4F46E5; padding: 8px 12px; border-radius: 8px; font-weight: bold; margin: 10px 0; font-family: monospace; font-size: 16px; text-align: center;">
              ${ke}
            </div>
            <p style="color: #059669; font-weight: 600;">📩 Automated notification & email sent to Employee with updated password.</p>
          </div>
        `,confirmButtonColor:"#4f46e5"})}catch(d){console.error(d),Ze.fire("Error","Could not reset password. Please try again.","error")}finally{Dt(!1)}},ne=kt(i),Qe=(i.role||"").toLowerCase(),Ut=!ne&&Qe.includes("designer"),Bt=!ne&&(Qe.includes("technician")||Qe==="tech"),Gr=[{id:"all",label:"All"},...ne||Ut?[{id:"requests",label:"Requests"}]:[],...ne||!Ut&&!Bt?[{id:"followups",label:"Follow-ups"},{id:"leads",label:"Leads"},{id:"quotations",label:"Quotations"}]:[],...ne||Bt?[{id:"services",label:"Services"}]:[]],Yt=N.filter(d=>!Xe.has(d.id)),H=Yt.filter(d=>!je.has(d.id)).length,de=Yt.filter(d=>b==="all"?!0:b==="requests"?d.category==="requests"||d.type==="password_reset"||d.type==="password_completed"||d.type==="design_sent":b==="followups"?d.category==="followups"||d.type==="overdue"||d.type==="today_followup":b==="leads"?d.category==="leads"||d.type==="new_lead"||d.type==="converted":b==="quotations"?d.category==="quotations"||d.type==="version_update"||d.type==="design_completed":b==="services"?d.category==="services"||d.type?.startsWith("service_"):!0);j.useEffect(()=>{const d=u.trim().toLowerCase();if(!d){w([]),A(!1);return}w(Ta.filter(I=>I.label.toLowerCase().includes(d))),A(!0)},[u]),j.useEffect(()=>{const d=I=>{r.current&&!r.current.contains(I.target)&&A(!1)};return document.addEventListener("mousedown",d),()=>document.removeEventListener("mousedown",d)},[]);const Vt=d=>{p(""),A(!1),t(d)},Jr=()=>{e?e():f(d=>!d)};return o.jsxs(o.Fragment,{children:[o.jsxs("nav",{className:"fixed top-0 left-0 w-full z-[1000] flex items-center justify-between px-5 bg-white border-b border-slate-200/80 shadow-xs",style:{minHeight:"62px"},children:[o.jsxs("div",{className:"flex items-center gap-3",children:[o.jsx("button",{onClick:Jr,className:"md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition",title:"Toggle Sidebar","aria-label":"Toggle navigation menu",children:o.jsx(Me,{icon:Mo,"aria-hidden":"true"})}),o.jsx(Oe,{to:"/dashboard",className:"flex items-center",children:o.jsx("img",{src:Fa,alt:"NNIT",width:"96",height:"40",className:"h-10 w-auto object-contain"})})]}),o.jsxs("div",{className:"flex items-center gap-3 ml-auto",children:[l&&o.jsxs("div",{ref:r,className:"relative hidden md:flex",children:[o.jsxs("div",{className:"flex items-center bg-slate-50 border border-slate-200 rounded-full px-3.5 py-1.5 gap-2 w-52 focus-within:w-72 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition-all duration-300",children:[o.jsx(Fe,{className:"w-4 h-4 text-slate-400 shrink-0"}),o.jsx("input",{type:"text",value:u,onChange:d=>p(d.target.value),placeholder:"Quick search…",className:"flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 min-w-0"}),u&&o.jsx("button",{onClick:()=>{p(""),A(!1)},className:"text-slate-400 hover:text-slate-600 shrink-0",children:o.jsx(Me,{icon:Oa,className:"w-3 h-3"})})]}),y&&o.jsx("div",{className:"absolute top-full mt-2 right-0 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden",children:g.length===0?o.jsx("div",{className:"px-4 py-3 text-sm text-slate-400",children:"No pages found"}):g.map(d=>o.jsxs("button",{onClick:()=>Vt(d.path),className:"w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors",children:[o.jsx(Fe,{className:"w-3.5 h-3.5 text-slate-400"})," ",d.label]},d.path))})]}),l?o.jsxs(o.Fragment,{children:[o.jsxs("button",{onClick:()=>window.dispatchEvent(new CustomEvent("openCarParkingAIChat")),className:"flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-700 hover:to-violet-800 text-white text-xs font-bold shadow-sm hover:shadow-indigo-500/20 transition-all duration-300 transform hover:scale-105 active:scale-95 border border-indigo-500/30",title:"Open Car Parking AI Assistant",children:[o.jsxs("div",{className:"relative flex items-center justify-center",children:[o.jsx(nn,{className:"w-4 h-4 text-indigo-100 animate-pulse"}),o.jsx("span",{className:"absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-400 border border-white rounded-full"})]}),o.jsx("span",{className:"hidden sm:inline tracking-tight",children:"Car Parking AI"}),o.jsx(sn,{className:"w-3.5 h-3.5 text-indigo-200"})]}),o.jsx("div",{className:"relative",children:o.jsxs("button",{onClick:()=>O(!0),className:`relative p-2.5 rounded-2xl text-slate-600 hover:bg-blue-50/80 transition-all duration-300 ${H>0?"bg-blue-50/90 text-blue-600 ring-2 ring-blue-400/40 shadow-xs animate-ring-pulse":"hover:text-slate-900"}`,title:"Notifications",children:[o.jsx(he,{className:`w-5 h-5 transition-transform ${H>0?"animate-bell-ring text-blue-600":""}`}),H>0&&o.jsx("span",{className:"absolute -top-1 -right-1 min-w-[20px] h-[20px] bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[11px] font-extrabold rounded-full flex items-center justify-center px-1 leading-none shadow-md border-2 border-white animate-badge-pulse",children:H>99?"99+":H})]})}),o.jsx(Oe,{to:"/profile",className:"flex items-center gap-1.5 p-2 rounded-full text-slate-600 hover:bg-slate-100 transition",title:"Profile",children:o.jsx(Qr,{className:"w-5 h-5"})}),o.jsxs("button",{onClick:zt,className:"flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-all",children:[o.jsx(Jt,{className:"w-4 h-4"}),o.jsx("span",{className:"hidden sm:inline",children:"Logout"})]})]}):o.jsx(Oe,{to:"/login",className:"px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 transition shadow-sm",children:"Login"})]})]}),_&&o.jsxs("div",{className:"fixed inset-0 z-[1200] overflow-hidden",children:[o.jsx("div",{className:"fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity animate-fade-in",onClick:()=>O(!1)}),o.jsx("div",{className:"fixed inset-y-0 right-0 max-w-full flex pl-10",children:o.jsxs("div",{ref:n,className:"w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-drawer-slide",children:[o.jsxs("div",{className:"bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white p-5 shrink-0 border-b border-blue-700/60 shadow-lg relative overflow-hidden",children:[o.jsx("div",{className:"absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none"}),o.jsxs("div",{className:"flex items-start justify-between gap-3 relative z-10",children:[o.jsxs("div",{className:"flex items-center gap-3.5",children:[o.jsx("div",{className:"w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center border border-white/30 shadow-md backdrop-blur-md shrink-0",children:o.jsx(he,{className:"w-5 h-5 text-white"})}),o.jsxs("div",{children:[o.jsxs("div",{className:"flex items-center gap-2",children:[o.jsx("h2",{className:"text-base font-bold text-white tracking-tight",children:"Notifications"}),H>0&&o.jsxs("span",{className:"bg-amber-400 text-slate-900 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shadow-xs animate-bounce-subtle",children:[H," New"]})]}),o.jsx("p",{className:"text-xs text-blue-100/90 mt-0.5",children:ne?"Admin View — All CRM alerts & requests":`Showing alerts for ${i.name||i.email||"your account"}`})]})]}),o.jsxs("div",{className:"flex items-center gap-2",children:[o.jsx("button",{onClick:Ur,className:`w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20 transition-all hover:scale-105 active:scale-95 shadow-xs ${Je?"animate-spin":""}`,title:"Refresh Notifications",children:o.jsx(Zr,{className:"w-4 h-4"})}),o.jsx("button",{onClick:()=>O(!1),className:"w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20 transition-all hover:scale-105 active:scale-95 shadow-xs",title:"Close Drawer",children:o.jsx(qt,{className:"w-4 h-4"})})]})]}),o.jsx("div",{className:"flex items-center gap-2 mt-5 overflow-x-auto no-scrollbar pb-1 relative z-10",children:Gr.map(d=>{const I=b===d.id;return o.jsx("button",{onClick:()=>X(d.id),className:`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${I?"bg-white text-blue-700 shadow-md border border-white scale-[1.03]":"bg-white/15 hover:bg-white/25 text-white/90 hover:text-white border border-white/20"}`,children:d.label},d.id)})})]}),o.jsxs("div",{className:"flex items-center justify-between px-5 py-3 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-md text-xs shrink-0",children:[o.jsxs("span",{className:"font-semibold text-slate-600 flex items-center gap-2",children:[o.jsx("span",{className:"w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block"}),"Showing ",de.length," notifications"]}),o.jsxs("div",{className:"flex items-center gap-4",children:[H>0&&o.jsxs("button",{onClick:Br,className:"text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition-all hover:underline",children:[o.jsx(Xt,{className:"w-3.5 h-3.5"})," Mark all read"]}),de.length>0&&o.jsxs("button",{onClick:Vr,className:"text-slate-400 hover:text-red-500 font-semibold flex items-center gap-1 transition-colors",children:[o.jsx(Kt,{className:"w-3.5 h-3.5"})," Clear"]})]})]}),o.jsx("div",{className:"flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60 custom-scrollbar",children:de.length===0?o.jsxs("div",{className:"flex flex-col items-center justify-center py-20 text-slate-400 text-center",children:[o.jsx("div",{className:"w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-3 text-slate-300",children:o.jsx(he,{className:"w-8 h-8"})}),o.jsxs("p",{className:"text-sm font-semibold text-slate-700",children:["No notifications in ",b]}),o.jsx("p",{className:"text-xs text-slate-400 mt-1",children:"Everything is up to date!"})]}):de.map(d=>{const I=je.has(d.id);return o.jsxs("div",{onClick:S=>Wt(d,S),className:`group relative bg-white border rounded-2xl p-4 transition-all duration-300 cursor-pointer shadow-2xs hover:shadow-md hover:-translate-y-0.5 animate-card-entry ${I?"border-slate-200/80 bg-white/90":"border-blue-200/90 bg-gradient-to-r from-blue-50/30 via-white to-white ring-1 ring-blue-100"}`,children:[!I&&o.jsx("span",{className:"absolute top-4 right-4 w-2.5 h-2.5 bg-blue-600 rounded-full ring-4 ring-blue-100/90 shadow-xs shrink-0 animate-pulse"}),o.jsxs("div",{className:"flex items-start gap-3.5",children:[o.jsx(Bo,{type:d.type}),o.jsxs("div",{className:"flex-1 min-w-0 pr-5",children:[o.jsxs("div",{className:"flex items-center gap-2",children:[(()=>{let S="text-blue-600";return d.badge==="VERSION"&&(S="text-purple-600"),d.badge==="PASSWORD REQUEST"&&(S="text-amber-600"),(d.badge==="OVERDUE"||d.badge==="SERVICE OVERDUE")&&(S="text-red-600"),(d.badge==="FOLLOW-UP"||d.badge==="NEW LEAD"||d.badge==="SERVICE TODAY"||d.badge==="ASSIGNED JOB")&&(S="text-indigo-600"),(d.badge==="CONVERTED"||d.badge==="PASSWORD UPDATED")&&(S="text-emerald-600"),d.badge==="UNASSIGNED SERVICE"&&(S="text-amber-600"),o.jsx("span",{className:`${S} font-extrabold text-[11px] uppercase tracking-wider`,children:d.badge})})(),o.jsx("span",{className:"text-[11px] text-slate-400 font-medium ml-1",children:zo(d.time)})]}),o.jsx("h3",{className:"text-sm font-bold text-slate-900 leading-snug mt-0.5 group-hover:text-blue-600 transition-colors",children:d.title}),o.jsx("p",{className:"text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2",children:d.body}),o.jsx("div",{className:"flex items-center justify-between mt-3 pt-0.5",children:d.actionType==="change_password"?o.jsxs("button",{onClick:S=>Wt(d,S),className:"px-3.5 py-1.5 rounded-xl bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer",children:[o.jsx(lt,{className:"w-3.5 h-3.5"})," Change Password"]}):I?o.jsxs("span",{className:"bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-0.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1",children:[o.jsx(Qt,{className:"w-3 h-3 text-emerald-600"})," Read"]}):o.jsxs("button",{onClick:S=>Ke(d.id,S),className:"text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition-colors",children:[o.jsx(Xt,{className:"w-3.5 h-3.5"})," Mark as read"]})})]})]}),o.jsx("button",{onClick:S=>Yr(d.id,S),className:"absolute bottom-3.5 right-3.5 text-slate-300 hover:text-red-500 p-1.5 rounded-xl hover:bg-red-50 transition-colors",title:"Delete notification",children:o.jsx(Kt,{className:"w-4 h-4"})})]},d.id)})})]})})]}),D&&o.jsx("div",{className:"fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-[1400] p-4 animate-fade-in",children:o.jsxs("div",{className:"bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-slide-in",children:[o.jsxs("div",{className:"px-6 py-4 bg-[#4f46e5] text-white flex items-center justify-between",children:[o.jsxs("div",{className:"flex items-center gap-2.5",children:[o.jsx(lt,{className:"w-5 h-5 text-white"}),o.jsx("h3",{className:"font-bold text-base tracking-tight",children:"Reset Password for Employee"})]}),o.jsx("button",{onClick:()=>Ne(null),className:"text-indigo-200 hover:text-white transition p-1 rounded-lg hover:bg-white/10",children:o.jsx(qt,{className:"w-5 h-5"})})]}),o.jsxs("div",{className:"p-6 space-y-4",children:[o.jsxs("div",{className:"bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-xs text-slate-700 space-y-1.5",children:[o.jsxs("div",{children:["Target Employee Email: ",o.jsx("strong",{className:"text-slate-900 font-semibold",children:D.email||"—"})]}),o.jsxs("div",{children:["Employee Name: ",o.jsx("strong",{className:"text-slate-900 font-semibold",children:D.name||"Staff Member"})]})]}),o.jsxs("div",{children:[o.jsx("label",{className:"block text-xs font-bold text-slate-700 mb-1.5",children:"Set New Password for Employee"}),o.jsxs("div",{className:"flex gap-2",children:[o.jsx("input",{type:"text",value:ke,onChange:d=>qe(d.target.value),placeholder:"Enter new password",className:"flex-1 px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"}),o.jsxs("button",{type:"button",onClick:()=>qe(Wo()),className:"px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 flex items-center gap-1.5 transition shrink-0 cursor-pointer",title:"Generate Secure Password",children:[o.jsx(en,{className:"w-3.5 h-3.5"})," Auto-Gen"]})]})]}),o.jsxs("div",{className:"p-3 bg-emerald-50/90 rounded-xl border border-emerald-200/90 text-xs text-emerald-800 flex items-start gap-2 leading-relaxed",children:[o.jsx("input",{type:"checkbox",checked:!0,readOnly:!0,className:"mt-0.5 accent-emerald-600 rounded shrink-0 cursor-default"}),o.jsx("span",{children:"Once saved, Admin resets the password and employee receives an automated notification & email with the updated password."})]})]}),o.jsxs("div",{className:"px-6 py-3.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-end gap-3",children:[o.jsx("button",{type:"button",onClick:()=>Ne(null),className:"px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer",children:"Cancel"}),o.jsxs("button",{type:"button",onClick:Hr,disabled:Lt,className:"px-5 py-2 bg-[#4f46e5] hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition shadow flex items-center gap-1.5 cursor-pointer",children:[o.jsx(Qt,{className:"w-4 h-4"}),o.jsx("span",{children:Lt?"Resetting…":"Reset & Notify Employee"})]})]})]})}),h&&o.jsxs("div",{className:"fixed inset-0 z-[1300] flex md:hidden",onClick:()=>f(!1),children:[o.jsx("div",{className:"fixed inset-0 bg-slate-950/50 backdrop-blur-xs"}),o.jsxs("div",{className:"relative w-72 h-full bg-white shadow-2xl flex flex-col z-10",onClick:d=>d.stopPropagation(),children:[o.jsxs("div",{className:"flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0",children:[o.jsx("img",{src:Fa,alt:"NNIT",width:"62",height:"26",style:{height:"26px",width:"auto"}}),o.jsx("button",{onClick:()=>f(!1),"aria-label":"Close navigation menu",className:"p-1.5 rounded-xl text-slate-500 hover:bg-slate-100",children:o.jsx(Me,{icon:Oa,"aria-hidden":"true"})})]}),o.jsxs("div",{className:"px-4 py-3 border-b border-slate-100 shrink-0",children:[o.jsxs("div",{className:"flex items-center bg-slate-50 border border-slate-200 rounded-full px-3 py-2 gap-2",children:[o.jsx(Fe,{className:"w-3.5 h-3.5 text-slate-400 shrink-0"}),o.jsx("input",{type:"text",value:u,onChange:d=>p(d.target.value),placeholder:"Quick search…",className:"flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"})]}),y&&g.length>0&&o.jsx("div",{className:"mt-2 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden",children:g.map(d=>o.jsxs("button",{onClick:()=>{Vt(d.path),f(!1)},className:"w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2 transition-colors",children:[o.jsx(Fe,{className:"w-3.5 h-3.5 text-slate-400"})," ",d.label]},d.path))})]}),o.jsx("div",{className:"flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-1",children:Ta.map(d=>o.jsx(Oe,{to:d.path,onClick:()=>f(!1),className:"px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition flex items-center gap-2",children:d.label},d.path))}),l&&o.jsx("div",{className:"px-4 py-4 border-t border-slate-100 shrink-0",children:o.jsxs("button",{onClick:()=>{f(!1),zt()},className:"w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition",children:[o.jsx(Jt,{className:"w-4 h-4"})," Logout"]})})]})]})]})};export{Ko as default};
//# sourceMappingURL=Navbar-8RZK0vmr.js.map

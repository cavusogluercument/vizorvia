export const PEOPLE=[
 {id:'ada',name:'Ada Yılmaz',handle:'ada.y',avatar:'AY',color:'#b7a57d',bio:'Anları, ışığı ve yolculukları topluyorum.',category:'Fotoğraf & seyahat'},
 {id:'deniz',name:'Deniz Kaya',handle:'deniz.k',avatar:'DK',color:'#7caaba',bio:'Deniz kenarından küçük hikâyeler.',category:'Doğa & keşif'},
 {id:'mira',name:'Mira Aydın',handle:'mira.studio',avatar:'MA',color:'#d9998b',bio:'Mekânlar, detaylar, tasarım.',category:'Tasarım & sanat'},
 {id:'can',name:'Can Demir',handle:'can.frame',avatar:'CD',color:'#a7bd7b',bio:'Her gün bir yeni kare.',category:'Sokak fotoğrafçılığı'},
 {id:'selin',name:'Selin Aras',handle:'selin.gun',avatar:'SA',color:'#bb8ed0',bio:'Yavaş yaşam, kahve, şehir.',category:'Yaşam tarzı'},
 {id:'atlas',name:'Atlas Öztürk',handle:'atlas.rota',avatar:'AÖ',color:'#e2b776',bio:'Bir sonraki rota neresi?',category:'Seyahat'},
];
export const CATEGORIES=['Tümü','Doğa','Mimari','Yaşam','Seyahat','Portre'];
export const SEED_POSTS=[
 {id:'p1',author:'ada',photo:0,location:'Kaşkar Dağları, Türkiye',caption:'Şehirden uzak, zamandan biraz daha yakın. Sabahın sessizliği hiçbir şeye benzemiyor. 🌿',category:'Doğa',likes:248,comments:[{author:'deniz',text:'Bu ışık inanılmaz güzel!'}],time:'2 saat önce'},
 {id:'p2',author:'selin',photo:1,location:'İstanbul, Türkiye',caption:'Küçük ritüeller, büyük mutluluklar. Bugünün kahvesi ☕',category:'Yaşam',likes:132,comments:[{author:'mira',text:'Mekânın sıcaklığı harika.'}],time:'4 saat önce'},
 {id:'p3',author:'mira',photo:2,location:'İzmir, Türkiye',caption:'Geometri, ışık ve gölgelerin arasından geçen bir öğleden sonra.',category:'Mimari',likes:187,comments:[],time:'Dün'},
 {id:'p4',author:'deniz',photo:3,location:'Vík, İzlanda',caption:'Okyanusun çizdiği sınırlar.',category:'Doğa',likes:321,comments:[],time:'Dün'},
 {id:'p5',author:'can',photo:4,location:'Kadıköy, İstanbul',caption:'Güneşin şehrin ritmine karıştığı an.',category:'Portre',likes:96,comments:[],time:'2 gün önce'},
 {id:'p6',author:'atlas',photo:5,location:'Akdeniz',caption:'Her gün batımı başka bir başlangıç.',category:'Seyahat',likes:273,comments:[],time:'2 gün önce'}
];
export function initialState(){
 return {version:1,profile:{name:'Ercüment Çavuşoğlu',handle:'ercument',bio:'Teknoloji, keşif ve yeni hikâyeler.',avatar:'EÇ',color:'#b4d891'},posts:structuredClone(SEED_POSTS),liked:[],saved:['p3'],following:['ada','deniz','mira'],seen:[],theme:'light',privacy:false,readNotices:false,messages:{ada:[{from:'ada',text:'Merhaba Ercüment! 🙌',time:'10:24'},{from:'me',text:'Merhaba Ada, yeni karelerin çok güzel!',time:'10:26'},{from:'ada',text:'Çok teşekkürler! Birlikte yeni rotalar keşfedelim.',time:'10:27'}],mira:[{from:'mira',text:'Yeni tasarım çalışmamı gördün mü?',time:'Dün'}],deniz:[{from:'deniz',text:'Hafta sonu fotoğraf turuna çıkalım mı?',time:'Dün'}]},stories:[]};
}
export function toggle(list,item){return list.includes(item)?list.filter(x=>x!==item):[...list,item]}
export function findPosts(posts,category='Tümü',query='',people=PEOPLE){const q=query.toLocaleLowerCase('tr').trim();return posts.filter(p=>(category==='Tümü'||p.category===category)&&(!q||[p.caption,p.category,p.location,people.find(x=>x.id===p.author)?.name,people.find(x=>x.id===p.author)?.handle].join(' ').toLocaleLowerCase('tr').includes(q)))}
export function addComment(state,id,text){const clean=String(text).trim().slice(0,500);if(!clean)return false;const post=state.posts.find(p=>p.id===id);if(!post)return false;post.comments.push({author:'me',text:clean});return true}
export function publishPost(state,{image,photo,caption,location,category}){if(!image&&photo==null)return null;const p={id:'p'+crypto.randomUUID(),author:'me',image,photo,caption:String(caption||'').trim().slice(0,1200),location:String(location||'').trim().slice(0,80),category:CATEGORIES.includes(category)&&category!=='Tümü'?category:'Yaşam',likes:0,comments:[],time:'Şimdi'};state.posts.unshift(p);return p}
export function sendMessage(state,peer,text){const clean=String(text).trim().slice(0,1000);if(!PEOPLE.some(p=>p.id===peer)||!clean)return false;(state.messages[peer]??=[]).push({from:'me',text:clean,time:'Şimdi'});return true}
export function loadState(storage){try{const data=JSON.parse(storage.getItem('vizorvia.v1'));if(data?.version===1&&Array.isArray(data.posts)&&data.profile&&Array.isArray(data.liked)&&Array.isArray(data.saved)&&Array.isArray(data.following)&&data.messages)return {...initialState(),...data};}catch{}return initialState()}

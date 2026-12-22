/**
 * brume : des nappes de brume glissent entre les plans d'un paysage. Chaque nappe passe derrière les reliefs plus
 * proches et devant les plus lointains ; elle s'accumule dans les creux et s'épaissit avec la distance.
 */
import { GLSL, monterPhoto, vuePhoto } from "../../labo/photo.js";

/* uM1 : r = éloignement (0 = tout près, 1 = au-delà du dernier plan), g = creux entre deux plans, b = ciel. uFond : couleur de l'air */
const FRAGMENT = `${GLSL}
uniform sampler2D uFond;uniform float uI;uniform float uE;uniform float uH;uniform float uS;
/* une nappe à la distance d : elle ne couvre que ce qui est plus loin qu'elle. b = 1 au creux du vallon, 0 bien au-dessus */
float nappe(vec2 q,float D,float b,float d,float g){float v=smoothstep(d-.02,d+.05,D);if(v<=0.)return 0.;
 float ech=mix(2.6,6.5,d),vit=mix(.085,.035,d); /* de près, plus grande et plus rapide */
 vec2 k=vec2(q.x-uS*uT*vit,q.y*2.6)*ech+g;
 vec2 t=vec2(bruit(k*.8+vec2(0.,uT*.06)).x,bruit(k*.8+vec2(4.7,-uT*.05)).x);
 float n=.62*bruit(k+.65*t).x+.30*bruit(k*2.3+1.1*t+vec2(-uS*uT*.10,uT*.05)).x+.13*bruit(k*5.1+1.6*t+vec2(-uS*uT*.16,0.)).x;
 /* le dessus de la nappe monte et descend, effiloché */
 float h=smoothstep(.05,.95,b*1.15+n*.62-.10);
 return v*h*smoothstep(.0,.22,b)*(.55+.45*smoothstep(-.5,.5,n))*mix(.34,.62,d);}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 base=texture2D(uPhoto,uv).rgb;vec3 m=texture2D(uM1,uv).rgb;
 if(uA<=0.||m.r<.02){gl_FragColor=vec4(base,1.);return;}
 float asp=uR.x/uR.y;vec2 q=uv*vec2(1.,1./asp);
 float D=m.r,b=pow(m.g,1./max(uE,.1)),t=1.;
 t*=1.-nappe(q,D,b,.14,0.)*uI*uA;t*=1.-nappe(q,D,b,.32,13.)*uI*uA;t*=1.-nappe(q,D,b,.50,29.)*uI*uA;
 t*=1.-nappe(q,D,b,.66,47.)*uI*uA;t*=1.-nappe(q,D,b,.82,61.)*uI*uA;
 /* le ciel au-dessus du dernier relief reste clair */
 float a=(1.-max(t,0.))*(1.-m.b);
 /* la brume prend la couleur du ciel juste au-dessus de l'horizon, un peu plus froide dans les creux proches */
 vec3 ci=vec3(0.);for(int i=-3;i<=3;i++)ci+=texture2D(uFond,vec2(clamp(uv.x+float(i)*.07,.02,.98),uH)).rgb/7.;ci=mix(ci,vec3(lum(ci))*vec3(.93,.98,1.06),.45);
 ci*=mix(.74,.97,smoothstep(.1,.9,D));
 vec3 c=mix(base,ci,min(a,.93));
 c+=(h21(gl_FragCoord.xy)-.5)/255.;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}
`;

const parDistance = (zones) => [...zones].sort((a, b) => b.distance - a.distance);

/** éloignement de chaque pixel : les plans sont peints du plus lointain au plus proche */
const eloignement = (zones, l, h, { peindre }) => {
  const total = new Float32Array(l * h).fill(1);
  for (const z of parDistance(zones)) {
    const m = peindre([{ ...z, intensite: 1 }], l, h, 0.003, "centre");
    for (let i = 0; i < total.length; i++) total[i] += (z.distance - total[i]) * m[i];
  }
  return total;
};

/** creux des vallons : 1 juste au-dessus des plans plus proches (ligne de crête lissée), puis décroît en montant */
const creux = (zones, l, h, { peindre, flouter }) => {
  const total = new Float32Array(l * h), tri = parDistance(zones), r = Math.round(l * 0.03);
  const cretes = tri.map((z) => {
    const m = peindre([{ ...z, intensite: 1 }], l, h, 0, "centre"), c = new Float32Array(l).fill(h);
    for (let x = 0; x < l; x++) for (let y = 0; y < h; y++) if (m[y * l + x] > 0.5) { c[x] = y; break; }
    return c;
  });
  // pour chaque plan : le haut de tout ce qui passe devant lui, colonne par colonne
  const devant = [-1, ...tri.keys()].map((k) => {
    const c = new Float32Array(l).fill(h), doux = new Float32Array(l);
    for (let i = k + 1; i < tri.length; i++) for (let x = 0; x < l; x++) c[x] = Math.min(c[x], cretes[i][x]);
    for (let x = 0; x < l; x++) { let s = 0; for (let j = -r; j <= r; j++) s += c[Math.min(l - 1, Math.max(0, x + j))] * (r + 1 - Math.abs(j)); doux[x] = s / (r + 1) ** 2; }
    return doux;
  });
  for (let x = 0; x < l; x++) for (let y = 0; y < h; y++) {
    let k = tri.length - 1;
    while (k >= 0 && y < cretes[k][x]) k--;
    const loin = k < 0 ? 1 : tri[k].distance;
    // au loin, tout est plus petit : la nappe aussi
    total[y * l + x] = Math.exp(-Math.max(0, devant[k + 1][x] - y) / (h * (0.17 - 0.12 * loin)));
  }
  return flouter(total, l, h, 0.001 * l);
};

export const scene = {"version":1,"zones":[
  {"type":"plan","points":[[0,0.8766],[0.0029,0.8797],[0.0088,0.8719],[0.0117,0.8781],[0.0244,0.8646],[0.0303,0.8499],[0.0361,0.8585],[0.042,0.8578],[0.0508,0.8441],[0.0557,0.8459],[0.0645,0.83],[0.0771,0.8272],[0.083,0.8156],[0.0898,0.8191],[0.0928,0.8109],[0.0957,0.8137],[0.1006,0.7945],[0.1133,0.7859],[0.1201,0.7695],[0.1367,0.7531],[0.1484,0.7759],[0.1553,0.7808],[0.1572,0.777],[0.1641,0.785],[0.1689,0.7753],[0.1709,0.7802],[0.1758,0.7667],[0.1787,0.7764],[0.1885,0.7618],[0.1943,0.7702],[0.21,0.6984],[0.2188,0.6984],[0.2285,0.6813],[0.2344,0.6875],[0.2432,0.6744],[0.249,0.6797],[0.2529,0.6741],[0.2803,0.7028],[0.2871,0.6947],[0.291,0.7066],[0.2969,0.7137],[0.3037,0.7112],[0.3066,0.7216],[0.3174,0.7188],[0.3203,0.7305],[0.3252,0.7309],[0.3369,0.7531],[0.3457,0.7492],[0.3506,0.7641],[0.3643,0.775],[0.375,0.7792],[0.3818,0.7724],[0.3877,0.7851],[0.4043,0.7975],[0.4082,0.8106],[0.416,0.8088],[0.4277,0.8278],[0.4316,0.818],[0.4395,0.8328],[0.4434,0.8253],[0.4492,0.8297],[0.4561,0.8439],[0.4619,0.8467],[0.4648,0.8403],[0.4697,0.8411],[0.4736,0.8523],[0.4814,0.8561],[0.4863,0.8491],[0.4941,0.8624],[0.499,0.8571],[0.5059,0.8684],[0.5127,0.8656],[0.5195,0.8738],[0.5254,0.8721],[0.5293,0.8804],[0.5342,0.8704],[0.5439,0.8863],[0.5518,0.8886],[0.5537,0.8829],[0.5645,0.8922],[0.5693,0.8843],[0.5771,0.8928],[0.5869,0.8895],[0.5938,0.9022],[0.5977,0.8916],[0.6016,0.9012],[0.6123,0.9064],[0.6172,0.8962],[0.624,0.9042],[0.627,0.8994],[0.6289,0.905],[0.6348,0.9031],[0.6416,0.9203],[0.6465,0.9156],[0.6592,0.9443],[0.6904,0.9491],[0.6982,0.9609],[0.709,0.9503],[0.7178,0.9656],[0.7256,0.9556],[0.7295,0.9678],[0.7334,0.9572],[0.7373,0.9578],[0.7441,0.98],[0.7471,0.9734],[0.7539,0.9878],[0.7578,0.9822],[0.7617,0.9922],[0.7715,0.9891],[0.7715,1],[0,1]],"distance":0.1},
  {"type":"plan","points":[[0,0.65],[0.0293,0.6375],[0.0518,0.6207],[0.0654,0.6218],[0.0791,0.6134],[0.0811,0.6173],[0.0918,0.6085],[0.0977,0.6125],[0.1084,0.5985],[0.1377,0.591],[0.1484,0.573],[0.1523,0.5784],[0.1553,0.5715],[0.1836,0.5729],[0.1992,0.5642],[0.2178,0.574],[0.2197,0.5694],[0.2266,0.5727],[0.2314,0.5635],[0.2383,0.5699],[0.2461,0.5654],[0.2559,0.5726],[0.2617,0.5653],[0.2686,0.5771],[0.2764,0.5753],[0.2793,0.5841],[0.2822,0.5789],[0.293,0.5875],[0.2979,0.5835],[0.3008,0.5911],[0.3154,0.601],[0.3203,0.5923],[0.3252,0.593],[0.3311,0.602],[0.3379,0.6019],[0.3418,0.6111],[0.3467,0.6035],[0.3545,0.6156],[0.3652,0.621],[0.3691,0.6161],[0.373,0.6238],[0.376,0.617],[0.3818,0.6255],[0.3916,0.6232],[0.3945,0.6327],[0.4023,0.6323],[0.4053,0.6402],[0.416,0.6462],[0.4229,0.642],[0.4268,0.6537],[0.4395,0.6478],[0.4424,0.6601],[0.457,0.6763],[0.46,0.673],[0.4668,0.6855],[0.4746,0.6797],[0.4834,0.6837],[0.4863,0.6944],[0.4971,0.6855],[0.5107,0.703],[0.5176,0.6984],[0.5234,0.7106],[0.5264,0.7042],[0.5312,0.7128],[0.5371,0.7109],[0.5459,0.7204],[0.5488,0.7157],[0.5576,0.7174],[0.5605,0.7237],[0.5703,0.7212],[0.5742,0.7327],[0.5791,0.7275],[0.5859,0.7469],[0.5996,0.7344],[0.6084,0.7372],[0.6152,0.7247],[0.6221,0.7341],[0.626,0.727],[0.6318,0.7335],[0.6377,0.7264],[0.6416,0.7355],[0.6445,0.7306],[0.6494,0.7334],[0.6533,0.7254],[0.6631,0.731],[0.6689,0.7213],[0.6738,0.7319],[0.6807,0.7346],[0.6885,0.7342],[0.6924,0.726],[0.7109,0.7329],[0.7129,0.7288],[0.7207,0.7388],[0.7256,0.7324],[0.7305,0.7448],[0.7402,0.7356],[0.7471,0.7473],[0.7529,0.74],[0.7588,0.753],[0.7803,0.7559],[0.7832,0.762],[0.7969,0.7569],[0.8135,0.7707],[0.8154,0.767],[0.8301,0.7891],[0.835,0.7875],[0.8398,0.7969],[0.8428,0.7928],[0.8477,0.8069],[0.8516,0.8056],[0.8633,0.8284],[0.874,0.8297],[0.8789,0.8422],[0.8877,0.8412],[0.8975,0.8662],[0.9004,0.8628],[0.9053,0.8722],[0.9092,0.8681],[0.9121,0.8756],[0.916,0.8747],[0.9248,0.8956],[0.9277,0.8906],[0.9336,0.9075],[0.9463,0.9081],[0.9531,0.92],[0.958,0.9184],[0.9727,0.9434],[0.9785,0.966],[1,0.9803],[1,1],[0,1]],"distance":0.25},
  {"type":"plan","points":[[0,0.5547],[0.0732,0.4961],[0.1494,0.4223],[0.1592,0.421],[0.1748,0.4082],[0.1846,0.4202],[0.1934,0.4118],[0.2031,0.4229],[0.2061,0.4178],[0.2139,0.4206],[0.2158,0.4151],[0.2188,0.4224],[0.2441,0.4234],[0.2607,0.4313],[0.292,0.4219],[0.2959,0.427],[0.2979,0.4227],[0.3301,0.4278],[0.3447,0.4424],[0.3496,0.437],[0.3545,0.4442],[0.3711,0.4464],[0.375,0.453],[0.3779,0.4498],[0.4033,0.4665],[0.4072,0.4594],[0.4141,0.4686],[0.416,0.4642],[0.4287,0.4651],[0.4463,0.4761],[0.4482,0.4717],[0.4629,0.4787],[0.4707,0.4753],[0.4727,0.4803],[0.4873,0.4764],[0.5137,0.494],[0.5205,0.4864],[0.5332,0.4928],[0.5361,0.4888],[0.5381,0.4938],[0.5879,0.4933],[0.6094,0.5104],[0.6143,0.5069],[0.623,0.5167],[0.6309,0.5149],[0.6406,0.5258],[0.6455,0.5213],[0.6523,0.5353],[0.6592,0.532],[0.6709,0.5477],[0.6748,0.5457],[0.6777,0.5539],[0.6875,0.5556],[0.7236,0.5988],[0.7285,0.5929],[0.7363,0.6098],[0.7393,0.6077],[0.7529,0.6231],[0.7578,0.6352],[0.7617,0.6325],[0.7695,0.6473],[0.7764,0.6534],[0.7812,0.65],[0.791,0.6682],[0.7988,0.675],[0.8018,0.6719],[0.8096,0.6849],[0.8311,0.6952],[0.835,0.7031],[0.8389,0.6963],[0.8438,0.7116],[0.8496,0.7036],[0.8564,0.7147],[0.8584,0.7105],[0.8623,0.7162],[0.875,0.7115],[0.8789,0.7172],[0.8838,0.7111],[0.8857,0.7158],[0.9023,0.7148],[0.9082,0.7072],[0.9307,0.7225],[0.9336,0.7153],[0.9375,0.7245],[0.9424,0.7188],[0.959,0.7426],[0.9668,0.749],[0.9688,0.7447],[0.9727,0.7534],[0.9756,0.747],[0.9824,0.7649],[0.9893,0.7656],[1,0.7787],[1,1],[0,1]],"distance":0.42},
  {"type":"plan","points":[[0,0.4354],[0.0361,0.4056],[0.0596,0.3892],[0.0684,0.3686],[0.0791,0.3678],[0.1094,0.3526],[0.1191,0.3489],[0.124,0.3497],[0.1289,0.3452],[0.1504,0.3374],[0.168,0.3333],[0.1982,0.3354],[0.2236,0.3302],[0.2334,0.3335],[0.2578,0.3349],[0.2773,0.3315],[0.2842,0.3334],[0.291,0.3304],[0.332,0.3287],[0.3672,0.3406],[0.3926,0.3446],[0.4268,0.3717],[0.4629,0.3859],[0.5391,0.4059],[0.5859,0.4124],[0.5947,0.4105],[0.6055,0.4156],[0.6113,0.4148],[0.627,0.4208],[0.6475,0.4352],[0.6572,0.4448],[0.6904,0.4662],[0.6982,0.4784],[0.708,0.4822],[0.7344,0.5049],[0.7471,0.5088],[0.7588,0.5163],[0.7764,0.5177],[0.7822,0.5252],[0.79,0.5214],[0.8057,0.5323],[0.8105,0.5322],[0.8164,0.5362],[0.8203,0.535],[0.833,0.5376],[0.8545,0.5519],[0.8604,0.5518],[0.8848,0.5657],[0.8887,0.5654],[0.8975,0.5721],[0.9219,0.5798],[0.9268,0.587],[0.9316,0.5889],[0.9375,0.5957],[0.9424,0.5948],[0.9512,0.6031],[0.959,0.6051],[0.9697,0.6188],[0.9814,0.6288],[0.9883,0.6389],[0.9932,0.6388],[1,0.6469],[1,1],[0,1]],"distance":0.58},
  {"type":"plan","points":[[0.3906,0.3436],[0.416,0.3418],[0.4199,0.3387],[0.4531,0.3301],[0.4707,0.3359],[0.4756,0.3396],[0.4873,0.3416],[0.5576,0.3659],[0.5879,0.3657],[0.5967,0.3687],[0.6094,0.3672],[0.6133,0.3641],[0.6279,0.3668],[0.6436,0.3642],[0.6592,0.3749],[0.6816,0.3777],[0.7031,0.3891],[0.7266,0.4059],[0.748,0.4229],[0.7529,0.4324],[0.7627,0.4333],[0.7695,0.4433],[0.79,0.4569],[0.8086,0.4656],[0.8232,0.4687],[0.8564,0.4818],[0.8682,0.4901],[0.8828,0.485],[0.8916,0.4998],[0.9023,0.5074],[0.9072,0.5179],[0.9316,0.5342],[0.9385,0.5455],[0.9443,0.5418],[0.9473,0.5424],[0.9619,0.5575],[0.9707,0.5602],[0.9756,0.5674],[0.9814,0.5718],[0.9893,0.5711],[1,0.5848],[1,1],[0.3906,1]],"distance":0.68},
  {"type":"plan","points":[[0,0.3361],[0.0068,0.3407],[0.0107,0.3385],[0.0186,0.3438],[0.0322,0.3476],[0.0557,0.3329],[0.0801,0.3291],[0.0879,0.3247],[0.1016,0.3116],[0.1152,0.3055],[0.123,0.3047],[0.1348,0.3125],[0.168,0.2978],[0.1777,0.2993],[0.1904,0.296],[0.2266,0.2673],[0.2334,0.2645],[0.2402,0.2657],[0.252,0.2618],[0.2627,0.2653],[0.2812,0.254],[0.2988,0.2529],[0.3271,0.2402],[0.3584,0.2436],[0.3975,0.2335],[0.4092,0.2392],[0.4248,0.2399],[0.4326,0.2426],[0.4561,0.2375],[0.4844,0.2468],[0.498,0.2444],[0.5127,0.2516],[0.5166,0.2508],[0.5215,0.2459],[0.5273,0.2503],[0.5332,0.2473],[0.54,0.251],[0.5537,0.2468],[0.5596,0.2497],[0.5771,0.25],[0.5918,0.2579],[0.6064,0.2603],[0.6133,0.2586],[0.6211,0.2646],[0.6348,0.2701],[0.6504,0.271],[0.6689,0.2829],[0.6758,0.2943],[0.7002,0.3006],[0.7275,0.3138],[0.7402,0.3132],[0.75,0.3159],[0.7754,0.3309],[0.832,0.3443],[0.876,0.3731],[0.9014,0.3689],[0.9258,0.3709],[1,0.3996],[1,1],[0,1]],"distance":0.8},
  {"type":"plan","points":[[0,0.2602],[0.0137,0.2531],[0.0273,0.2527],[0.0547,0.2376],[0.0713,0.2323],[0.0996,0.2279],[0.1172,0.2369],[0.1299,0.2355],[0.1367,0.2465],[0.1592,0.2357],[0.1914,0.2307],[0.2305,0.2378],[0.2393,0.2422],[0.248,0.2419],[0.2588,0.237],[0.2891,0.253],[0.3027,0.2518],[0.3271,0.2409],[0.3594,0.2439],[0.376,0.24],[0.3896,0.2407],[0.3955,0.2434],[0.4014,0.2412],[0.4463,0.2433],[0.457,0.2469],[0.4648,0.2442],[0.498,0.2466],[0.5146,0.2518],[0.5215,0.2496],[0.5596,0.255],[0.5645,0.259],[0.5703,0.2559],[0.5801,0.2598],[0.5859,0.2578],[0.6172,0.2619],[0.6357,0.2704],[0.6514,0.2704],[0.6797,0.2874],[0.7061,0.2793],[0.7148,0.2794],[0.7305,0.2812],[0.751,0.2893],[0.7637,0.2845],[0.8018,0.2846],[0.8184,0.2911],[0.8477,0.2832],[0.8555,0.2854],[0.8623,0.2755],[0.8916,0.264],[0.8975,0.2642],[0.9043,0.2698],[0.9131,0.2725],[0.9219,0.2711],[0.9277,0.2818],[0.9326,0.2836],[0.957,0.2695],[0.9688,0.2665],[1,0.2504],[1,1],[0,1]],"distance":0.9},
  {"type":"plan","points":[[0,0.2108],[0.0361,0.198],[0.0596,0.2015],[0.0664,0.2051],[0.084,0.2032],[0.0986,0.2075],[0.1113,0.2009],[0.1201,0.1998],[0.126,0.2024],[0.1309,0.2005],[0.1367,0.2026],[0.1719,0.1932],[0.1826,0.1872],[0.1934,0.1919],[0.2021,0.1867],[0.2178,0.1952],[0.2305,0.1908],[0.2383,0.1957],[0.2451,0.1968],[0.252,0.1928],[0.2578,0.1958],[0.291,0.2014],[0.3125,0.2091],[0.3799,0.2069],[0.3896,0.2098],[0.4014,0.2098],[0.417,0.2078],[0.4238,0.2033],[0.4414,0.205],[0.4541,0.2032],[0.4951,0.2144],[0.5107,0.2152],[0.5205,0.221],[0.542,0.2142],[0.5605,0.2203],[0.5684,0.2182],[0.5752,0.2228],[0.584,0.2176],[0.5918,0.2224],[0.6084,0.2171],[0.6162,0.2218],[0.6328,0.2243],[0.6533,0.219],[0.6602,0.2224],[0.667,0.2217],[0.6807,0.2256],[0.6885,0.2231],[0.6953,0.2252],[0.7012,0.224],[0.7119,0.2292],[0.7217,0.2279],[0.7314,0.2217],[0.748,0.2188],[0.7588,0.2223],[0.7773,0.2189],[0.7861,0.2206],[0.7939,0.2169],[0.8145,0.2155],[0.8223,0.2199],[0.8271,0.2147],[0.8467,0.2135],[0.8594,0.2205],[0.8711,0.2145],[0.8867,0.2141],[0.8916,0.2112],[0.9102,0.2222],[0.917,0.2215],[0.9258,0.2281],[0.9355,0.2263],[0.9482,0.2285],[0.9619,0.2253],[0.9668,0.2291],[0.9795,0.2259],[0.9893,0.2299],[1,0.2297],[1,1],[0,1]],"distance":0.96}
]};

export const effet = {
  id: "brume",
  version: 1,
  photo: true,
  nom: "Nappes de brume",
  famille: "shader",
  resume: "La brume glisse entre les plans d'un paysage, plus dense dans les creux et au loin.",
  role: "Creuser la profondeur d'une photo de paysage. Les reliefs restent nets et immobiles.",
  usages: ["Image d'accueil", "Bannière de voyage", "Écran de veille ou d'attente"],
  origine: "sHADEX",
  themes: ["sombre", "clair"],
  cibles: ["[data-fx-photo]", "img"],
  zones: { requises: [["plan"]], facultatives: ["ciel", "cache"] },
  parametres: [
    { cle: "anime", nom: "Animer", type: "interrupteur", defaut: true },
    { cle: "intensite", nom: "Densité de la brume", type: "plage", min: 0.3, max: 1.5, pas: 0.1, defaut: 1 },
    { cle: "hauteur", nom: "Hauteur des nappes", type: "plage", min: 0.4, max: 2, pas: 0.1, defaut: 1 },
    { cle: "vitesse", nom: "Vitesse", type: "plage", min: 0.3, max: 2, pas: 0.1, defaut: 1, unite: "×" },
    { cle: "gauche", nom: "Vent vers la gauche", type: "interrupteur", defaut: false },
  ],
  cout: {"repos": "Aucun calcul : la photo d'origine est affichée.", "actif": "30 images par seconde au plus, seulement quand l'image est visible.", "gpu": "Un shader sur 900 px de large au plus. Moyen pendant l'animation, nul ensuite."},
  mouvementReduit: "La photo reste fixe.",
  swift: { piste: "Metal : .colorEffect(ShaderLibrary.brume(.image(eloignement), .color(air), .float(temps))) sous TimelineView(.animation(minimumInterval: 1/30)), en pause hors écran. La carte d'éloignement se calcule une seule fois depuis la scène.", fichier: "swiftui.swift" },
  icone: '<path d="M3 11l5-6 4 5 2.5-3L21 12"/><path d="M3 15.5h11M17 15.5h4M6 19.5h12"/>',
  textes: {
    en: {"nom": "Drifting mist", "resume": "Mist slides between the layers of a landscape, thicker in the hollows and in the distance.", "role": "Add depth to a landscape photo. The ridges stay sharp and still.", "usages": ["Welcome image", "Travel banner", "Idle or waiting screen"], "cout": {"repos": "No computation: the original photo is shown.", "actif": "30 frames per second at most, only while the image is visible.", "gpu": "One shader, 900 px wide at most. Moderate while animating, none afterwards."}, "mouvementReduit": "The photo stays still.", "parametres": {"anime": "Animate", "intensite": "Mist density", "hauteur": "Height of the banks", "vitesse": "Speed", "gauche": "Wind to the left"}},
    es: {"nom": "Bancos de niebla", "resume": "La niebla se desliza entre los planos de un paisaje, más densa en los valles y a lo lejos.", "role": "Dar profundidad a una foto de paisaje. Los relieves quedan nítidos e inmóviles.", "usages": ["Imagen de bienvenida", "Cabecera de viaje", "Pantalla de reposo o de espera"], "cout": {"repos": "Ningún cálculo: se muestra la foto original.", "actif": "30 imágenes por segundo como máximo, solo mientras la imagen es visible.", "gpu": "Un shader de 900 px de ancho como máximo. Medio durante la animación, nulo después."}, "mouvementReduit": "La foto queda fija.", "parametres": {"anime": "Animar", "intensite": "Densidad de la niebla", "hauteur": "Altura de los bancos", "vitesse": "Velocidad", "gauche": "Viento hacia la izquierda"}},
    it: {"nom": "Banchi di foschia", "resume": "La foschia scivola tra i piani di un paesaggio, più densa negli avvallamenti e in lontananza.", "role": "Dare profondità a una foto di paesaggio. I rilievi restano nitidi e fermi.", "usages": ["Immagine di apertura", "Intestazione di viaggio", "Schermata di riposo o di attesa"], "cout": {"repos": "Nessun calcolo: si vede la foto originale.", "actif": "Al massimo 30 immagini al secondo, solo quando l'immagine è visibile.", "gpu": "Uno shader largo al massimo 900 px. Medio durante l'animazione, nullo dopo."}, "mouvementReduit": "La foto resta ferma.", "parametres": {"anime": "Animare", "intensite": "Densità della foschia", "hauteur": "Altezza dei banchi", "vitesse": "Velocità", "gauche": "Vento verso sinistra"}},
  },
  vue: { ...vuePhoto("brume", "cretes.jpg"), force: { intensite: 1.1 } },
  exemples: [{ nom: "Crêtes à l'aube", image: "cretes.jpg", scene }],

  monter: (racine, reglages, ctx) =>
    monterPhoto(racine, reglages, ctx, {
      id: "brume",
      fragment: FRAGMENT,
      besoins: effet.zones.requises,
      montee: 3.5,
      masques: [[
        { types: ["plan"], calcul: eloignement },
        { types: ["plan"], calcul: creux },
        { types: ["ciel"], adouci: 0.01 },
      ]],
      fond: { mode: "moyenne", groupes: [["plan", "ciel"]], rayon: 0.02 },
      exemple: () => effet.exemples[0],
      uniformes: (r, sc) => {
        // hauteur où l'on relève la couleur de l'air : juste au-dessus du plan le plus lointain
        const loin = parDistance(sc.zones.filter((z) => z.type === "plan"))[0];
        const y = Math.min(...loin.points.map((p) => p[1]));
        return { uI: r.intensite, uE: r.hauteur ?? 1, uH: 1 - Math.max(0.01, y - 0.025), uS: r.gauche ? -1 : 1 };
      },
    }),
};

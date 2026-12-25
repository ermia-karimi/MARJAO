/* MARJAO hydraulic cylinder catalog database.
 * Source: HAINZL Systemtechnik, Hydraulic Cylinders ISO 6020/2, brochure pages 2-11.
 * Manufacturer dimensions are stored independently. Raw dimension rows containing
 * + / ++ suffixes are not converted into overall lengths until their drawings/formulas
 * are mapped to the matching mounting code.
 */
window.MARJAO_JACK_CATALOGS = window.MARJAO_JACK_CATALOGS || {};
window.MARJAO_JACK_CATALOGS.hainzl_cd_dk = {
 id:"hainzl_cd_dk_iso6020_2",manufacturer:"HAINZL Systemtechnik",standard:"ISO 6020-2 / DIN 24554",
 series:{"25-100":"CD","125-200":"DK"},nominalWorkingPressureBar:160,manufacturerMaximumPressureBar:210,
 maximumStrokeMm:4000,pressurePolicy:"160 bar automatic limit; 210 bar requires confirmation for exact configuration.",
 source:{title:"HAINZL Hydraulic Cylinders ISO 6020/2",url:"https://www.hainzl.at/wp-content/uploads/2024/10/Zylinderbroschuere_ISO6020-2.pdf",pages:"2-11"},
 dimensionAvailability:{bodyOuterDiameter:{status:"not_numerically_resolved",drawingSymbol:"ØB",note:"The drawing shows ØB, but the available dimension table does not provide a verified numeric mapping for the complete cylinder body. Do not substitute rod-end B f9."},overallClosedLength:{status:"not_resolved",note:"Mounting reference dimensions are not overall closed length."},rodEnd:{status:"available",note:"A, B f9, CH and thread dimensions are published in the rod-end table."}},
 bores:{
  25:{series:"CD",rods:[12,18],minStroke:{general:0,MT4:5}},
  32:{series:"CD",rods:[14,18,22],minStroke:{general:0,MT4:10}},
  40:{series:"CD",rods:[18,22,28],minStroke:{general:0,MT4:10}},
  50:{series:"CD",rods:[22,28,36],minStroke:{general:0,MT4:15}},
  63:{series:"CD",rods:[28,36,45],minStroke:{general:0,MT4:25}},
  80:{series:"CD",rods:[36,45,56],minStroke:{general:0,MT4:30}},
  100:{series:"CD",rods:[45,56,70],minStroke:{general:0,MT4:40}},
  125:{series:"DK",rods:[56,70,90],minStroke:{general:0,MT4:50}},
  160:{series:"DK",rods:[70,90,110],minStroke:{general:0,MT4:65}},
  200:{series:"DK",rods:[90,110,140],minStroke:{general:0,MT4:75}}
 },
 ratedForcesAt160BarDaN:{
  25:{12:{push:785,pull:604},18:{push:785,pull:378}},
  32:{14:{push:1287,pull:1040},18:{push:1287,pull:880},22:{push:1287,pull:679}},
  40:{18:{push:2011,pull:1603},22:{push:2011,pull:1402},28:{push:2011,pull:1025}},
  50:{22:{push:3142,pull:2533},28:{push:3142,pull:2156},36:{push:3142,pull:1513}},
  63:{28:{push:4988,pull:4002},36:{push:4988,pull:3359},45:{push:4988,pull:2443}},
  80:{36:{push:8042,pull:6414},45:{push:8042,pull:5498},56:{push:8042,pull:4102}},
  100:{45:{push:12566,pull:10022},56:{push:12566,pull:8626},70:{push:12566,pull:6409}},
  125:{56:{push:19635,pull:15694},70:{push:19635,pull:13477},90:{push:19635,pull:9456}},
  160:{70:{push:32170,pull:26012},90:{push:32170,pull:21991},110:{push:32170,pull:16965}},
  200:{90:{push:50265,pull:40087},110:{push:50265,pull:35060},140:{push:50265,pull:25635}}
 },
 rodEndDimensions:{
  12:{A:14,B:24,CH:10,KK:"M10x1.25",KF:"M8x1",M:11,N:6.5,O:5,P:10},
  14:{A:16,B:26,CH:10,KK:"M12x1.25",KF:"M10x1.25",M:13,N:8,O:6,P:12},
  18:{A:18,B:30,CH:15,KK:"M14x1.5",KF:"M12x1.25",M:16,N:10,O:7,P:14},
  22:{A:22,B:34,CH:19,KK:"M16x1.5",KF:"M16x1.5",M:18,N:11,O:8,P:16},
  28:{A:28,B:42,CH:22,KK:"M20x1.5",KF:"M20x1.5",M:22,N:14,O:10,P:20},
  36:{A:36,B:50,CH:30,KK:"M27x2",KF:"M27x2",M:28,N:18,O:13,P:25},
  45:{A:45,B:60,CH:36,KK:"M33x2",KF:"M33x2",M:35,N:22,O:16,P:32},
  56:{A:56,B:72,CH:46,KK:"M42x2",KF:"M42x2",M:45,N:28,O:20,P:40},
  70:{A:63,B:88,CH:60,KK:"M48x2",KF:"M48x2",M:56,N:35,O:25,P:50},
  90:{A:85,B:108,CH:75,KK:"M64x3",KF:"M64x3",M:70,N:45,O:35,P:70},
  110:{A:95,B:133,CH:95,KK:"M80x3",KF:"M80x3",M:106,N:65,O:35,P:70},
  140:{A:112,B:163,CH:120,KK:"M100x3",KF:"M100x3",M:136,N:70,O:45,P:90}
 },
 mountings:{
  MX5:{code:"X",fc:0.7,label:"Front threaded holes"},ME5:{code:"A",fc:0.7,label:"Front flange"},
  ME6:{code:"B",fc:1.5,label:"Rear flange"},MS2:{code:"E",fc:0.7,label:"Feet"},
  MP5:{code:"D",fc:2,label:"Ball-jointed eye"},MP3:{code:"C",fc:2,label:"Male clevis"},
  MP1:{code:"M",fc:2,label:"Female clevis"},MT1:{code:"G",fc:1,label:"Front trunnions"},
  MT4:{code:"H",fc:1.5,label:"Intermediate trunnions"},MT2:{code:"L",fc:2,label:"Rear trunnions"},
  MX1:{code:"Q",fc:0.7,label:"Front and rear extended tie-rods"},MX3:{code:"R",fc:0.7,label:"Front extended tie-rods"},
  MX2:{code:"S",fc:1.5,label:"Rear extended tie-rods"},MX6:{code:"T",fc:1.5,label:"Rear threaded holes"}
 },
 mountingLengthReferences:{
  MX5:{code:"X",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Front threaded holes; longitudinal reference ZJ."},
  ME5:{code:"A",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Front flange; longitudinal reference ZJ."},
  ME6:{code:"B",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Rear flange; longitudinal reference ZJ."},
  MS2:{code:"E",row:"SS",strokeSuffix:"+",strokeMultiplier:1,description:"Feet; longitudinal reference SS."},
  MP5:{code:"D",row:"XO",strokeSuffix:"+",strokeMultiplier:1,description:"Ball-jointed eye; longitudinal reference XO."},
  MP3:{code:"C",row:"XC",strokeSuffix:"+",strokeMultiplier:1,description:"Male clevis; longitudinal reference XC."},
  MP1:{code:"M",row:"XC",strokeSuffix:"+",strokeMultiplier:1,description:"Female clevis; longitudinal reference XC."},
  MT1:{code:"G",row:"ZG",strokeSuffix:"+",strokeMultiplier:1,description:"Front trunnions; longitudinal reference ZG."},
  MT4:{code:"H",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Intermediate trunnions; longitudinal reference ZJ."},
  MT2:{code:"L",row:"ZL",strokeSuffix:"+",strokeMultiplier:1,description:"Rear trunnions; longitudinal reference ZL."},
  MX1:{code:"Q",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Front and rear extended tie-rods; longitudinal reference ZJ."},
  MX3:{code:"R",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Front extended tie-rods; longitudinal reference ZJ."},
  MX2:{code:"S",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Rear extended tie-rods; longitudinal reference ZJ."},
  MX6:{code:"T",row:"ZJ",strokeSuffix:"+",strokeMultiplier:1,description:"Rear threaded holes; longitudinal reference ZJ."}
 },
 getHydraulicSizingCandidates({designForceN,strokeMm,mountCode="AUTO",maxPressureBar=160,efficiency=0.9,maxResults=12}){
  const force=Number(designForceN),stroke=Number(strokeMm),eta=Number(efficiency),pMax=Number(maxPressureBar);
  if(!Number.isFinite(force)||force<=0||!Number.isFinite(stroke)||stroke<=0||stroke>this.maximumStrokeMm||!Number.isFinite(eta)||eta<=0||eta>1||!Number.isFinite(pMax)||pMax<=0||pMax>160)return [];
  const mounts=mountCode==="AUTO"?Object.keys(this.mountings):[mountCode];
  const requiredForceDaN=force/10,out=[];
  for(const boreMm of this.dimensions.boreMm){
   const areaMm2=Math.PI*boreMm*boreMm/4;
   const extendBar=force/(areaMm2*eta)*10;
   if(extendBar>pMax)continue;
   for(const rodMm of (this.bores[boreMm]?.rods||[])){
    const annularAreaMm2=areaMm2-Math.PI*rodMm*rodMm/4;
    if(annularAreaMm2<=0)continue;
    const retractBar=force/(annularAreaMm2*eta)*10;
    const requiredBar=Math.max(extendBar,retractBar);
    if(requiredBar>pMax)continue;
    const rated=this.ratedForcesAt160BarDaN?.[boreMm]?.[rodMm];
    if(!rated)continue;
    const usablePushDaN=rated.push*eta,usablePullDaN=rated.pull*eta;
    if(requiredForceDaN>usablePushDaN||requiredForceDaN>usablePullDaN)continue;
    const end=this.rodEndDimensions[rodMm];
    for(const code of mounts){
     const mounting=this.mountings[code];
     if(!mounting)continue;
     const minStroke=this.bores[boreMm].minStroke?.[code]??this.bores[boreMm].minStroke?.general??0;
     if(stroke<minStroke)continue;
     const datum=this.getMountingDatumDistanceMm(boreMm,code,stroke);
     const mountingDimension=this.getMountingDimensionData(boreMm,code,stroke);
     const pistonRodReferenceDimension=this.getDimensionRowData(boreMm,"PJ",stroke);
     const bodyAxisReferenceDimension=this.getDimensionRowData(boreMm,"Y",0);
     const bucklingGeometry=this.getBucklingIdealLengthMm(code,stroke);
     out.push({manufacturer:"HAINZL",series:this.bores[boreMm].series,boreMm,rodMm,rodThread:end?.KK||null,rodEndDimensions:end?{A:end.A,Bf9:end.B,CH:end.CH,KK:end.KK}:null,mountCode:code,mountingCode:mounting.code,fc:mounting.fc,extendPressureBar:extendBar,retractPressureBar:retractBar,requiredPressureBar:requiredBar,requiredForceDaN:requiredForceDaN,ratedPushForce160BarDaN:rated.push,ratedPullForce160BarDaN:rated.pull,usablePushForceDaN:usablePushDaN,usablePullForceDaN:usablePullDaN,forceUtilization:Math.max(requiredForceDaN/usablePushDaN,requiredForceDaN/usablePullDaN),minStrokeMm:minStroke,bucklingFactor:mounting.fc,bucklingIdealLengthMm:bucklingGeometry?.idealLengthMm??null,bucklingForceRequiredDaN:requiredForceDaN,bucklingCurveLimitDaN:null,mountingReference:datum,mountingDimension,pistonRodReferenceDimension,bodyAxisReferenceDimension,closedLength:null,dimensionAvailability:this.dimensionAvailability,overallClosedLengthAvailable:false,bucklingStatus:"not_digitized",status:"manufacturer_force_and_catalog_geometry_candidate_only"});
    }
   }
  }
  return out.sort((a,b)=>a.boreMm-b.boreMm||b.rodMm-a.rodMm||a.requiredPressureBar-b.requiredPressureBar).slice(0,Math.max(1,Number(maxResults)||12));
 },
 getBucklingLimitDaN(rodDiameterMm,idealLengthMm){
  const rod=Number(rodDiameterMm),length=Number(idealLengthMm);
  const points=this.buckling?.curves?.[rod];
  if(!Array.isArray(points)||points.length<2||!Number.isFinite(length)||length<=0)return null;
  const sorted=points.slice().sort((a,b)=>a.idealLengthMm-b.idealLengthMm);
  if(length<sorted[0].idealLengthMm||length>sorted[sorted.length-1].idealLengthMm)return null;
  for(let i=1;i<sorted.length;i++){
   const a=sorted[i-1],b=sorted[i];
   if(length<=b.idealLengthMm){
    const t=(Math.log(length)-Math.log(a.idealLengthMm))/(Math.log(b.idealLengthMm)-Math.log(a.idealLengthMm));
    const force=Math.exp(Math.log(a.maxPushingForceDaN)+t*(Math.log(b.maxPushingForceDaN)-Math.log(a.maxPushingForceDaN)));
    return {rodDiameterMm:rod,idealLengthMm:length,maxPushingForceDaN:force,method:"log-log interpolation",source:"HAINZL rod selection chart"};
   }
  }
  return null;
 },
 verifyBuckling(rodDiameterMm,idealLengthMm,actualPushingForceDaN){
  const actual=Number(actualPushingForceDaN);
  if(!Number.isFinite(actual)||actual<0)return {status:"invalid_input"};
  const limit=this.getBucklingLimitDaN(rodDiameterMm,idealLengthMm);
  if(!limit)return {status:this.buckling?.chartDigitized?"outside_chart_range":"not_digitized",limitDaN:null,actualPushingForceDaN:actual};
  return {status:actual<=limit.maxPushingForceDaN?"pass":"fail",limitDaN:limit.maxPushingForceDaN,actualPushingForceDaN:actual,utilization:limit.maxPushingForceDaN>0?actual/limit.maxPushingForceDaN:null,rodDiameterMm:Number(rodDiameterMm),idealLengthMm:Number(idealLengthMm),method:limit.method,source:limit.source};
 },
 getBucklingIdealLengthMm(mountCode,strokeMm,spacerMm=0,rodExtensionMm=0){
  const fc=this.buckling?.fcByMounting?.[mountCode];
  const stroke=Number(strokeMm),spacer=Number(spacerMm),extension=Number(rodExtensionMm);
  if(!Number.isFinite(fc)||![stroke,spacer,extension].every(Number.isFinite)||stroke<0||spacer<0||extension<0)return null;
  const combinedLengthMm=stroke+spacer+extension;
  return {mountCode,fc,strokeMm:stroke,spacerMm:spacer,rodExtensionMm:extension,combinedLengthMm,idealLengthMm:combinedLengthMm*fc,source:"HAINZL ISO 6020/2 buckling verification chart instructions"};
 },
 evaluateBuckling({mountCode,rodDiameterMm,strokeMm,actualPushingForceDaN,spacerMm=0,rodExtensionMm=0}){
  const geometry=this.getBucklingIdealLengthMm(mountCode,strokeMm,spacerMm,rodExtensionMm);
  if(!geometry)return {status:"invalid_input",reason:"invalid_mount_or_length"};
  const rod=Number(rodDiameterMm),force=Number(actualPushingForceDaN);
  if(!Number.isFinite(rod)||rod<=0||!Number.isFinite(force)||force<=0)return {status:"invalid_input",reason:"invalid_rod_or_force",...geometry};
  const check=this.verifyBuckling(rod,geometry.idealLengthMm,force);
  return {...geometry,...check,rodDiameterMm:rod,actualPushingForceDaN:force,manufacturer:"HAINZL",standard:"ISO 6020-2",safetyNote:check.status==="not_digitized"?"Manufacturer chart data is not digitized; no pass/fail conclusion is permitted.":check.status==="outside_chart_range"?"Operating point is outside the digitized manufacturer chart range; no extrapolation is permitted.":"Compare only against the digitized HAINZL manufacturer chart."};
 },
 getDimensionRowData(boreMm,row,strokeMm=0){
  const boreIndex=this.dimensions.boreMm.indexOf(Number(boreMm));
  if(boreIndex<0||!this.dimensions.rows[row]||!Number.isFinite(Number(strokeMm))||Number(strokeMm)<0)return null;
  const raw=this.dimensions.rows[row][boreIndex];
  if(raw===undefined||raw===null)return null;
  const text=String(raw),match=text.match(/^(\\d+(?:\\.\\d+)?)([+]{1,2})?(?:\\s*\\(\\*\\))?$/);
  const baseMm=match?Number(match[1]):null;
  const strokeMultiplier=match?(match[2]==='++'?2:match[2]==='+'?1:0):null;
  return {row,rawValue:text,baseMm,strokeMultiplier,strokeContributionMm:strokeMultiplier===null||strokeMultiplier===0?0:Number(strokeMm)*strokeMultiplier,valueMm:baseMm===null?null:baseMm+Number(strokeMm)*strokeMultiplier,nonIsoMarked:/\\(\\*\\)/.test(text),source:this.source};
 },
 getMountingDimensionData(boreMm,mountCode,strokeMm=0){
  const boreIndex=this.dimensions.boreMm.indexOf(Number(boreMm));
  const ref=this.mountingLengthReferences[mountCode];
  if(boreIndex<0||!ref||!Number.isFinite(Number(strokeMm))||Number(strokeMm)<0)return null;
  const raw=this.dimensions.rows[ref.row]?.[boreIndex];
  if(raw===undefined||raw===null)return null;
  const text=String(raw),match=text.match(/^([0-9]+(?:[.][0-9]+)?)([+]{1,2})$/);
  const baseMm=match?Number(match[1]):null;
  const strokeMultiplier=match?(match[2]==='++'?2:1):null;
  return {manufacturer:this.manufacturer,series:this.series[boreMm<=100?'25-100':'125-200'],boreMm:Number(boreMm),mountCode,row:ref.row,rawValue:text,baseMm,strokeMultiplier,strokeContributionMm:strokeMultiplier===null?null:Number(strokeMm)*strokeMultiplier,referenceValueMm:baseMm===null?null:baseMm+Number(strokeMm)*strokeMultiplier,dimensionType:'mounting_reference_only',notOverallClosedLength:true,source:this.source};
 },
 getMountingDatumDistanceMm(boreMm,mountCode,strokeMm){
  const boreIndex=this.dimensions.boreMm.indexOf(Number(boreMm));
  const ref=this.mountingLengthReferences[mountCode];
  if(boreIndex<0||!ref||!(Number(strokeMm)>=0))return null;
  const raw=this.dimensions.rows[ref.row]?.[boreIndex];
  if(typeof raw!=="string")return null;
  const match=raw.match(/^(\d+(?:\.\d+)?)\+$/);
  if(!match)return null;
  const baseMm=Number(match[1]),strokeContributionMm=Number(strokeMm)*ref.strokeMultiplier;
  return {mountCode,row:ref.row,baseMm,strokeContributionMm,valueMm:baseMm+strokeContributionMm,source:"HAINZL ISO 6020/2 mounting drawing",dimensionType:"manufacturer mounting-reference dimension"};
 },
 dimensions:{
  boreMm:[25,32,40,50,63,80,100,125,160,200],
  rows:{
   AA:[40,47,59,74,91,117,137,179,219,269],BB:[19,24,35,46,46,59,59,81,92,115],
   BD:[20,25,29,38,48,58,68,88,108,125],BG:[12,15,16,18,18,24,24,30,35,40],
   CB:["16(*)",16,20,30,30,40,50,"64(*)","80(*)",80],CD:[10,12,14,20,20,28,36,45,56,70],
   CF:[40,45,60,74,90,110,130,164,200,240],CO:["—","—",12,12,16,16,16,20,30,40],
   CX:["12 - 0.008","16 - 0.008","20 - 0.012","25 - 0.012","30 - 0.012","40 - 0.012","50 - 0.012","60 - 0.015","80 - 0.015","100 - 0.020"],
   DD:["M5x0.8","M6x1","M8x1","M12x1.25","M12x1.25","M16x1.5","M16x1.5","M22x1.5","M27x2","M30x2"],
   Emax:[40,45,60,75,90,115,130,165,200,245],EE:["G 1/4","G 1/4","G 3/8","G 1/2","G 1/2","G 3/4","G 3/4","G 1","G 1","G 1 1/4"],
   EP:[9,12,14,18,20,24,30,38,47,58],EW:[12,16,20,30,30,40,50,60,70,80],EX:[10,14,16,20,22,28,35,44,55,70],
   F:[10,10,10,16,16,20,22,22,25,25],FB:[5.5,6.6,11,14,14,18,18,22,26,33],
   G:[32,35.5,46,45,45,52,55,87,95,117],GF:[25,25,38,38,38,45,45,58,58,76],
   H:[5,5,"—","—","—","—","—","—","—","—"],JA:[32,35.5,46,45,45,52,55,65,70,92],
   KB:[7,10,13,17,17,23,23,30,35,37],KC:["—","—",4,4.5,4.5,5,6,6,8,8],
   L:[13,19,19,32,32,39,54,57,63,82],LH:[19,22,31,37,44,57,63,82,101,122],
   LT:[16,20,25,31,38,48,58,72,92,116],MRmax:[12,17,17,29,29,34,50,53,59,78],
   MSmax:[20,22.5,29,33,40,50,62,80,100,120],PJ:["49+ (*)","47+ (*)","58+ (*)","62+ (*)","64+ (*)","77+ (*)","78+ (*)","117+","130+","165+"],
   R:[27,33,41,52,65,83,97,126,155,190],RD:[38,42,62,74,"88 (**)","105 (**)","125 (**)","150 (**)","170 (**)","210 (**)"],
   RT:["M5","M6","M8","M12","M12","M16","M16","M22","M27","M30"],SB:[6.6,9,11,14,18,18,26,26,33,39],
   SS:["73+","73+","98+","92+","86+","105+","102+","131+","130+","172+"],ST:[8.5,12.5,12.5,19,26,26,32,32,38,44],
   TC:[38,44,63,76,89,114,127,165,203,241],TD:[12,16,20,25,32,40,50,63,80,100],
   TG:[28.3,33.2,41.7,52.3,64.3,82.7,96.9,125.9,154.9,190.2],TM:[48,55,76,89,100,127,140,178,215,279],
   TO:[51,58,87,105,117,149,162,208,253,300],TS:[54,63,83,102,124,149,172,210,260,311],
   UM:[68,79,108,129,150,191,220,278,341,439],UO:[65,70,110,130,145,180,200,250,300,360],
   US:[72,84,103,127,161,186,216,254,318,381],UT:[58,68,95,116,139,178,207,265,329,401],
   UW:[45,50,70,90,100,130,140,180,215,300],VD:[6,12,12,9,13,9,"10 / 9","10 / 10","10 / 7","10 / 7"],
   WF:[25,35,35,41,48,51,57,57,57,57],WH:[15,25,25,25,32,31,35,35,32,32],
   XC:["127+","147+","172+","191+","200+","229+","257+","289+","308+","381+"],XG:[44,54,57,64,70,76,71,75,75,85],
   XJ:["95+ (*)","109+ (*)","131+ (*)","136+ (*)","146+ (*)","165+ (*)","177+ (*)","214+ (*)","227+ (*)","271+ (*)"],
   XO:["130+","148+","178+","190+","206+","238+","261+","304+","337+","415+"],XS:[33,45,45,54,65,68,79,79,86,92],
   XVmin:[68,84,97,106,118,133,147,167,182,212],XVmax:["71+","79+","92+","94+","98+","108+","113+","122+","120+","144+"],
   Y:["45 (*)","58 (*)","65 (*)","69 (*)","76 (*)","82 (*)","91 (*)","86","86","98"],YG:["45 (*)","58 (*)","65 (*)","69 (*)","76 (*)","82 (*)","79 (*)","86","86","98"],
   ZG:["114+","128+","153+","159+","168+","190+","191+","232+","245+","299+"],ZJ:["114+","128+","153+","159+","168+","190+","203+","232+","245+","299+"],
   ZL:["114+","128+","153+","159+","168+","190+","203+","254+","270+","324+"],ZM:["139++","163++","188++","200++","216++","241++","260++","289++","302++","356++"],
   ZP:["139++","163++","188++","200++","216++","241++","248++","289++","302++","356++"]
  },
  notes:["(*) Dimension differs from ISO 6020-2.","(**) RD is unified for the larger standard rod; smaller RD is available on request.","+ means add stroke; ++ means add twice the stroke.","Mounting-specific longitudinal reference rows are mapped in mountingLengthReferences. These references are not interchangeable with overall closed length: their start/end datums differ by mounting type. Full closed-length conversion remains disabled until each datum is normalized against the machine mounting points."]
 },
 buckling:{
  method:"Manufacturer chart: LI = FC × (stroke + spacer + rod extension); compare pushing force and rod diameter with the chart.",
  fcByMounting:{MX5:0.7,ME5:0.7,MX3:0.7,MX1:0.7,ME6:1.5,MX2:1.5,MX6:1.5,MT1:1,MP3:2,MP5:2,MT2:2,MP1:2,MS2:0.7,MT4:1.5},
  chartAvailable:true,chartDigitized:false,idealLengthHelperAvailable:true,curves:{},curveDataStatus:"awaiting calibrated extraction",axis:{x:{name:"maxPushingForceDaN",unit:"daN",min:100,max:100000,scale:"log10"},y:{name:"idealLengthMm",unit:"mm",min:100,max:10000,scale:"log10"}},interpolation:"log-log; no extrapolation outside digitized data range",
  note:"The buckling chart is graphical and has not yet been digitized; do not treat an Euler approximation as an exact transcription."
 }
};

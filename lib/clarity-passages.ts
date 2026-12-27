/** Map a retrieved passage back to original text without inventing page/line metadata.
 * Retrieval normalizes whitespace; keep original characters and spacing in the reader.
 */
export function findPassageRange(body:string,quote:string):{start:number;end:number}|null{
 const needle=quote.replace(/\s+/g,' ').trim();
 if(!needle)return null;
 const starts:number[]=[],ends:number[]=[],characters:string[]=[];
 for(const match of body.matchAll(/\s+|\S/g)){
  characters.push(/^\s/.test(match[0])?' ':match[0]);
  starts.push(match.index!);
  ends.push(match.index!+match[0].length);
 }
 const index=characters.join('').indexOf(needle);
 return index<0?null:{start:starts[index],end:ends[index+needle.length-1]};
}

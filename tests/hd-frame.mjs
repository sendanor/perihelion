// Observe only the current HD frame. A full canvas blit erases the previous
// scene even if the new labels are drawn at different pixel coordinates.
export async function watchFrame(page){
  await page.evaluate(()=>{
    const ctx=document.querySelector('#view canvas').getContext('2d')
    const {drawImage,fillText,canvas}=ctx
    const labels=new Map()
    window.readHDFrame=()=>Array.from(labels.values()).join(' ')
    ctx.drawImage=function(image,...args){
      const result=drawImage.call(this,image,...args)
      if(args.length===4 && args[0]===0 && args[1]===0 &&
          args[2]===canvas.width && args[3]===canvas.height)labels.clear()
      return result
    }
    ctx.fillText=function(text,x,y,...rest){
      labels.set(x+','+y,text)
      return fillText.call(this,text,x,y,...rest)
    }
  })
}

export const frameText=page=>page.evaluate(()=>window.readHDFrame())

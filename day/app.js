// The pre-Ritm gym worker answers every navigation with the cached gym
// HTML, even for /day/. That page loads this relative, classic script.
// Install the narrower scope and reload once it can serve the real shell.
if (document.querySelector('main#app') && location.pathname.startsWith('/day/')) {
  const box=document.querySelector('main#app')
  document.title='Ритм'
  box.innerHTML='<section class="panel centered"><h2>Открываю «Ритм»…</h2><p>Первый запуск займёт несколько секунд.</p></section>'
  const showRetry=()=>{
    box.innerHTML='<section class="panel centered"><h2>Проверь подключение</h2><p>Для первого запуска нужен интернет.</p><a class="btn soft" href="/day/">Повторить</a></section>'
  }
  ;(async()=>{
    const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    const sw=reg.installing||reg.waiting||reg.active
    if(!sw)throw Error('Missing day worker')
    function refresh(){
      if(sw.state==='activated')location.reload()
      if(sw.state==='redundant')showRetry()
    }
    sw.addEventListener('statechange',refresh)
    refresh()
  })().catch(showRetry)
  setTimeout(showRetry,18000)
}

importScripts('engine.js')
onmessage = ({data}) => postMessage(execute(data))

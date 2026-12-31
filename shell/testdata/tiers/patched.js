var a=[1,2]; print([...a]); Array.prototype[Symbol.iterator]=function*(){yield 42}; print([...a]);
function r(s){return s.replace(/a/,"b")} r("a"); r("a"); RegExp.prototype.exec=(e=>function(s){print("exec");return e.call(this,s)})(RegExp.prototype.exec); print(r("a"));

// A derived class with fields and no constructor of its own: calling what makes the fields must not lose the object.
// Many classes, since it takes a collection between the compilation of the one and of the other.
var bad = 0, sum = 0;
for (var j = 0; j < 60; j++) {
  var [B, C] = (0, eval)("[class B" + j + " { b = " + j + " }, 0]"), keep = [];
  C = (0, eval)("B => class C" + j + " extends B { z = [" + j + "]; y = {}; }")(B);
  for (var i = 0; i < 700; i++) {
    var o = new C(i);
    if (o === undefined || o.z[0] !== j) bad++; else sum += o.b;
    keep[i & 63] = [o, { i }, "s" + i];
  }
}
print(bad, sum);

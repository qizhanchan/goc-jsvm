"""ICU resource bundles with the fallback rules of ures_getByKeyWithFallback:
the parent chain, and aliases that start again at the requested locale."""
import glob, os
from icutxt import parse, Alias

class Tree:
    def __init__(self, icu, tree):
        self.name = tree
        self.b = {}
        self.alias = {}
        self.parent = {}
        for f in glob.glob(os.path.join(icu, tree, '*.txt')):
            v = parse(f)
            n = os.path.basename(f)[:-4]
            if not isinstance(v, dict):
                v = {}
            if '%%ALIAS' in v:
                self.alias[n] = v['%%ALIAS']
                continue
            if '%%Parent' in v:
                self.parent[n] = v['%%Parent']
            self.b[n] = v
        self.memo = {}

    def up(self, loc):
        if loc == 'root':
            return None
        if loc in self.parent:
            return self.parent[loc]
        if '_' in loc:
            return loc[:loc.rindex('_')]
        return 'root'

    def chain(self, loc):
        while loc:
            if loc in self.b:
                yield loc
            loc = self.up(loc)

    @staticmethod
    def target(a, tree):
        p = a.split('/')
        assert p[0] == '' and p[1] == 'LOCALE', a
        return tuple(p[2:])

    def get(self, loc, path, depth=0):
        """The value at path: a leaf, a list, a dict (only for presence) or
        None."""
        assert depth < 20
        key = (loc, path)
        if key in self.memo:
            return self.memo[key]
        r = None
        for l in self.chain(loc):
            v = self.b[l]
            i = 0
            while i < len(path) and isinstance(v, dict) and path[i] in v:
                v = v[path[i]]
                i += 1
                if isinstance(v, Alias):
                    r = self.get(loc, self.target(v, self) + path[i:], depth + 1)
                    self.memo[key] = r
                    return r
            if i == len(path):
                r = v
                break
        self.memo[key] = r
        return r

    def keys(self, loc, path, depth=0):
        """All child names of the table at path, over the chain and aliases."""
        assert depth < 20
        o = set()
        for l in self.chain(loc):
            v = self.b[l]
            i = 0
            while i < len(path) and isinstance(v, dict) and path[i] in v:
                v = v[path[i]]
                i += 1
                if isinstance(v, Alias):
                    return o | self.keys(loc, self.target(v, self) + path[i:], depth + 1)
            if i == len(path) and isinstance(v, dict):
                o |= set(v)
        return o

    def order(self, loc, path, depth=0):
        """Those names in ICU's order: bundle by bundle, each one sorted."""
        assert depth < 20
        o = []
        for l in self.chain(loc):
            v = self.b[l]
            i = 0
            while i < len(path) and isinstance(v, dict) and path[i] in v:
                v = v[path[i]]
                i += 1
                if isinstance(v, Alias):
                    return o + [k for k in self.order(loc, self.target(v, self) + path[i:], depth + 1) if k not in o]
            if i == len(path) and isinstance(v, dict):
                o += [k for k in sorted(v) if k not in o]
        return o

    def leaves(self, loc, path, out, prefix, skip=None):
        """out[prefix/…] = every string or array below path."""
        for k in self.keys(loc, path):
            if skip and skip(k):
                continue
            p = path + (k,)
            v = self.get(loc, p)
            if isinstance(v, dict):
                self.leaves(loc, p, out, prefix + '/' + k, skip)
            elif v is not None:
                out[prefix + '/' + k] = join(v)

def join(v, sep='\x1f'):
    if isinstance(v, (list, tuple)):
        return sep.join(join(x, '\x1e') for x in v)
    return str(v)

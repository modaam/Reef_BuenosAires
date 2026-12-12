"""Extract polylines (vector paths) from a page incl. form XObjects. Usage: paths.py PDF PAGE"""
import sys, json
from pypdf import PdfReader
from pypdf.generic import ContentStream

def mul(a, b):
    # 3x3 affine as 6-tuple (a b c d e f)
    a0, b0, c0, d0, e0, f0 = a
    a1, b1, c1, d1, e1, f1 = b
    return (a0*a1 + b0*c1, a0*b1 + b0*d1, c0*a1 + d0*c1, c0*b1 + d0*d1,
            e0*a1 + f0*c1 + e1, e0*b1 + f0*d1 + f1)

def tx(m, x, y):
    return (m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5])

polys = []
texts = []
def run(content_obj, resources, ctm, reader):
    cs = ContentStream(content_obj, reader)
    stack = []
    cur = []
    lw = 1.0
    for operands, op in cs.operations:
        op = op.decode() if isinstance(op, bytes) else op
        if op == "q": stack.append((ctm, lw))
        elif op == "Q": ctm, lw = stack.pop()
        elif op == "cm":
            ctm = mul(tuple(float(v) for v in operands), ctm)
        elif op == "w": lw = float(operands[0])
        elif op == "m":
            if len(cur) > 1: polys.append({"pts": cur, "lw": lw, "closed": False, "op": "?"})
            cur = [tx(ctm, float(operands[0]), float(operands[1]))]
        elif op == "l":
            cur.append(tx(ctm, float(operands[0]), float(operands[1])))
        elif op == "c":
            cur.append(tx(ctm, float(operands[4]), float(operands[5])))
        elif op in ("v", "y"):
            cur.append(tx(ctm, float(operands[2]), float(operands[3])))
        elif op == "re":
            x, y, w, h = (float(v) for v in operands)
            polys.append({"pts": [tx(ctm, x, y), tx(ctm, x+w, y), tx(ctm, x+w, y+h), tx(ctm, x, y+h)], "lw": lw, "closed": True, "op": "re"})
        elif op in ("S", "s", "f", "F", "f*", "B", "B*", "b", "b*", "n"):
            if len(cur) > 1: polys.append({"pts": cur, "lw": lw, "closed": op in ("s", "b", "b*"), "op": op})
            cur = []
        elif op == "Do":
            name = operands[0]
            xo = resources["/XObject"][name].get_object()
            if xo.get("/Subtype") == "/Form":
                m = tuple(float(v) for v in xo.get("/Matrix", [1, 0, 0, 1, 0, 0]))
                res = xo.get("/Resources", resources)
                res = res.get_object() if res is not None else resources
                run(xo, res, mul(m, ctm), reader)

r = PdfReader(sys.argv[1])
p = r.pages[int(sys.argv[2]) - 1]
run(p.get_contents(), p["/Resources"].get_object(), (1, 0, 0, 1, 0, 0), r)
json.dump(polys, open(sys.argv[3], "w"))
print(len(polys))

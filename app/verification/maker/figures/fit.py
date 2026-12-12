from PIL import Image
import numpy as np
im = np.array(Image.open("render/ur95_img100.png").convert("RGB")).astype(int)
R,G,B = im[...,0], im[...,1], im[...,2]
blue = (abs(R-95)<40) & (abs(G-125)<40) & (B>160) & (B-R>60)
grey = (abs(R-G)<10) & (abs(G-B)<10) & (R>90) & (R<150)
X0, PXMM = 32, (1567-32)/800.0
Y0, PXKG = 1001, (1001-119)/12.0
def mm(x): return (x-X0)/PXMM
def kg(y): return (Y0-y)/PXKG
def centers(m, xs):
    out=[]
    for x in xs:
        ys=np.where(m[:300, x])[0] if m is grey else 250+np.where(m[250:1000, x])[0]
        if len(ys): out.append((x, ys.mean()))
    return np.array(out)
b = centers(blue, range(40, 1560))
# segments
seg1 = b[(b[:,0]>350)&(b[:,0]<690)]; seg2 = b[(b[:,0]>740)&(b[:,0]<1555)]
p1 = np.polyfit(seg1[:,0], seg1[:,1], 1); p2 = np.polyfit(seg2[:,0], seg2[:,1], 1)
flat = b[(b[:,0]<300)][:,1].mean()
xa = (flat - p1[1])/p1[0]; xk = (p2[1]-p1[1])/(p1[0]-p2[0]); yk = np.polyval(p1, xk)
print("blue flat kg %.2f; break at %.1f mm; knee %.1f mm %.2f kg; at 800mm %.2f kg" % (kg(flat), mm(xa), mm(xk), kg(yk), kg(np.polyval(p2, 1567))))
g = centers(grey, range(40, 330))
gflat = g[g[:,0]<200][:,1].mean(); gs = g[(g[:,0]>235)&(g[:,0]<310)]
pg = np.polyfit(gs[:,0], gs[:,1], 1)
print("grey flat kg %.2f; break at %.1f mm; reaches 10kg at %.1f mm" % (kg(gflat), mm((gflat-pg[1])/pg[0]), mm((flat-pg[1])/pg[0])))

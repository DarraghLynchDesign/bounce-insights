import sys
# thick "un" wave outline: stems at a, a+2r, a+4r; stroke w; top y T; U bowl bottom outer at yb; n arch top outer at yt; ends at baseline 0
def wave(a,r,w,T,yb,yt,end=0.0):
    h=w/2; b=a+2*r; c=a+4*r; R=r+h; q=r-h
    yU=yb-R; yN=yt+R
    f=lambda v:f"{v:.2f}"
    d=(f"M{f(a-h)} {f(T)}V{f(yU)}A{f(R)} {f(R)} 0 0 0 {f(b+h)} {f(yU)}V{f(yN)}"
       f"A{f(q)} {f(q)} 0 0 1 {f(c-h)} {f(yN)}V{f(end)}H{f(c+h)}V{f(yN)}"
       f"A{f(R)} {f(R)} 0 0 0 {f(b-h)} {f(yN)}V{f(yU)}A{f(q)} {f(q)} 0 0 1 {f(a+h)} {f(yU)}V{f(T)}Z")
    return d
if __name__=='__main__':
    a,r,w,T,yb,yt=map(float,sys.argv[1:7]); end=float(sys.argv[7]) if len(sys.argv)>7 else 0
    print(wave(a,r,w,T,yb,yt,end))

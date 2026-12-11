import os
from bisect import*
I=os.getenv('MAKEFUN_INPUT_DIR','/input');O=os.getenv('MAKEFUN_OUTPUT_DIR','/output')
f=os.listdir(I)[0]
a=map(int,open(I+'/'+f).read().split());w=open(O+'/'+f[:-2]+'out','w')
for _ in range(next(a)):
 d=[]
 for _ in range(next(a)):
  j=bisect_left(d,x:=next(a));d[j:j+1]=x,
 print(len(d),file=w)
import os
E=os.getenv;f,=os.listdir(I:=E('MAKEFUN_INPUT_DIR','/input'))
L=open(I+'/'+f).read().split();w=open(E('MAKEFUN_OUTPUT_DIR','/output')+'/'+f[:-2]+'out','w')
i=1
while L[i:]:
 R,C=map(int,L[i:i+2]);g='#'.join(L[i+2:(i:=i+R+2)])
 a=0;q=v={g.find('S')}
 while q and g.find('E')not in q:a+=1;q={x for p in q for x in(p-1,p+1,p-C-1,p+C+1)if 0<=x<len(g)and g[x]!='#'}-v;v|=q
 print(a if q else-1,file=w)
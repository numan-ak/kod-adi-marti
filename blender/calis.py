import sys; from insan import *
for k in map(int,sys.argv[1:]):
    t=time.time(); person(k); print('sure',round(time.time()-t))

import subprocess,json,sys
path='public/atelier'+sys.argv[1]
data=open(path+'.mp4','rb').read()
offset=data.index(b'avcC')
config=data[offset+4:offset-4+int.from_bytes(data[offset-4:offset],'big')]
packets=json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-select_streams','v','-show_packets','-show_entries','packet=pos,size,flags,pts','-of','json',path+'.mp4']))['packets']
assert len(packets)==121 and all(('K' in p['flags'])==(i%5==0) for i,p in enumerate(packets))
assert all(p['pts']<q['pts'] for p,q in zip(packets,packets[1:]))
json.dump(dict(codec='avc1.'+config[1:4].hex(),config=list(config),packets=[[int(p['pos']),int(p['size'])] for p in packets]),open(path+'.json','w'))

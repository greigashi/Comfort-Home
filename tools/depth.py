from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt,gaussian_filter
import numpy as np
def shape(coords,height,fall):
 img=Image.new("L",(1672,941))
 ImageDraw.Draw(img).polygon([(2*x,2*y) for x,y in coords],fill=1)
 d=distance_transform_edt(np.array(img))/2
 return height*(1-np.exp(-d/fall))
z=shape([(280,156),(351,159),(399,143),(466,111),(518,107),(549,112),(597,150),(612,162),(627,217),(616,273),(562,324),(531,338),(495,338),(441,326),(358,288),(281,293),(280,259),(351,249),(353,192),(280,189)],11,3.1)
z+=shape([(385,151),(478,109),(524,108),(552,114),(580,151),(474,139)],13,10)
z+=shape([(380,291),(413,264),(545,283),(589,271),(555,320),(528,337),(456,325)],12,12)
for pts in [[(650,192),(670,125),(687,111),(715,119),(722,138),(703,202),(688,217),(662,212)],[(694,283),(743,211),(763,206),(789,223),(786,242),(750,302),(720,312),(702,305)]]:
 z+=shape(pts,23,6)
y,x=np.indices(z.shape)/2
for a,b in [(693,135),(761,228)]:z+=10*(z>3)*np.exp(-((x-a)**2+(y-b)**2)/540)
for a,b in [(365,171),(365,264),(604,173),(613,222),(609,274)]:z+=5*np.exp(-((x-a)**2+(y-b)**2)/80)
gaussian_filter(z,3.1).astype('float32').tofile('/tmp/height')
open("/tmp/sheet","wb").write(Image.open("public/baby-phone.webp").convert("RGB").crop((0,0,941,820)).tobytes())
for name in ['baby','bed']:
 open('/tmp/'+name,'wb').write(Image.open('public/'+name+'.webp').convert('RGB').tobytes())

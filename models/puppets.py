"""Blender 4.5: generate two rigged, hand-tailored puppets from the project character designs.
All measurements below use the game's coordinates: +Y up, +Z toward the viewer.
"""
import bpy, math, random, os
from math import pi, sin, cos, sqrt, exp
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from pathlib import Path
from functools import lru_cache
out=Path(__file__).resolve().parents[1]/'assets'
out.mkdir(exist_ok=True)
tau=pi*2

def blender(p): return p[0],-p[2],p[1]
@lru_cache(None)
def rgb(c):
    return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))
def mix(a,b,t):return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def point(p,uv,c):
    verts.append(blender(p)); tex.append(uv)
    cols.append((rgb(c) if isinstance(c,str) else c)+(1.,))
    weights.setdefault(joint,[]).append(len(verts)-1)
def patch(rows,n,mat,fun):
    start=len(verts)
    for j in range(rows+1):
        for i in range(n+1):
            point(*fun(i/n,j/rows))
            if i*j:
                k=start+(n+1)*j+i
                faces.append((k-n-2,k-n-1,k,k-1)); mats.append(mat)
def ball(p,r,c,mat=0,n=12,angle=0,shade=None):
    if isinstance(r,(float,int)):r=(r,r,r)
    a,b,d=r
    def v(u,t):
        lat=(t-.5)*pi; lon=u*tau
        x=a*cos(lat)*sin(lon);y=b*sin(lat);z=d*cos(lat)*cos(lon)
        return (p[0]+x*cos(angle)-y*sin(angle),p[1]+y*cos(angle)+x*sin(angle),p[2]+z),(u*max(a,d)*tau*3,t*b*pi*3),shade(x,y,z) if shade else c
    patch(max(5,n//2+1),n,mat,v)
def profile(seq,c,mat=0,cx=0,cz=0,n=32,power=1):
    # Closed, contoured garment or shoe with an elliptical or softened square section.
    def s(a):return math.copysign(abs(a)**power,a)
    def v(u,t):
        row=seq[round(t*(len(seq)-1))]
        y,a,b=row[:3];x=a*s(sin(u*tau));z=b*s(cos(u*tau))
        return (cx+x,y,cz+z+(row[3] if len(row)>3 else 0)),(u*max(r[1] for r in seq)*17,y*3),c
    patch(len(seq)-1,n,mat,v)
def spline(pts,res):
    pts=list(map(V,pts))
    p=[pts[0]]+pts+[pts[-1]]
    result=[]
    for i in range(len(pts)-1):
        a,b,c,d=p[i:i+4]
        for j in range(res):
            t=j/res
            result.append((b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(-a+b*3-c*3+d)*t**3)*.5)
    return result+[pts[-1]]
def sweep(path,r,c,mat=0,n=7,res=2,twist=0,cap=True):
    pts=spline(path,res); l=len(pts)-1
    axis=V((0,0,1));basis=[];dist=0
    for j,p in enumerate(pts):
        if j:dist+=(p-pts[j-1]).length
        tangent=(pts[min(l,j+1)]-pts[max(0,j-1)]).normalized()
        if abs(tangent.dot(axis))>.995:axis=V((1,0,0)) if abs(tangent.x)<.9 else V((0,1,0))
        b=tangent.cross(axis).normalized()
        axis=b.cross(tangent).normalized()
        radius=r(j/l) if callable(r) else r
        if cap and j in (0,l):radius*=.04
        basis.append((p,axis,b,radius,dist))
    def v(u,t):
        p,a,b,rad,length=basis[round(t*l)]
        phi=tau*u
        scale=1+.116*sin(3*phi+twist*length) if twist else 1
        return p+(cos(phi)*a+sin(phi)*b)*rad*scale,(u*rad*18,length*3),c
    patch(l,n,mat,v)
def rope(path,r,c,mat=0):sweep(path,r,c,mat,8,3,94)
def stitch(path,color='ffdc92',size=.005):
    pts=spline(path,8)
    for a,b in zip(pts[::2],pts[1::2]):sweep([a,b],size,color,0,5,1,0,False)
def loop(p,rx,rz,r,c,mat=0):
    sweep([(p[0]+rx*sin(j*pi/16),p[1],p[2]+rz*cos(j*pi/16)) for j in range(33)],r,c,mat,8,1,0,False)
def bone(name,pos,parent='Torso'):
    global joint
    bones[name]=(pos,parent);joint=name
def use(name):
    global joint
    joint=name
def face():
    bone('Head',(0,1.226,0))
    y=1.562
    W=.394 if girl else .374
    def zz(x,h):return .04+.358*sqrt(max(.01,1-(x/W)**2-((h-y)/.364)**2))
    def blush(x,h,z):
        base=mix(rgb('f4ae7f'),rgb('ffd9a4'),.47+.47*h/.364)
        return mix(base,rgb('ec5d4b'),.73*exp(-((abs(x)-.238)**2/.009+(h+.052)**2/.0037)) if z>0 else 0)
    ball((0,y,.04),(W,.364,.358),skin,0,64,shade=blush)
    for s in [-1,1]:
        ball((s*.371,y-.037,.004),(.079,.091,.06),skin,0,16)
        ball((s*.386,y-.039,.052),(.048,.053,.025),'e68a66')
        for dx,dy in [(.18,-.044),(.21,-.076),(.24,-.04),(.272,-.068),(.243,-.096),(.289,-.028),(.312,-.067)]:
            ball((s*dx,y+dy,zz(dx,y+dy)+.001),.0075,'ad5030',0,8)
        # Eyebrows, embroidered lashes, glossy button eyes and two highlights.
        x=s*.152
        sweep([(s*a,b,zz(a,b)+.013) for a,b in [(.083,1.702),(.117,1.726),(.169,1.731),(.207,1.709)]],lambda t:.006+.014*sin(pi*t),hair,0,9,4,110)
        bone('Eye'+str(s),(x,1.615,.354),'Head')
        ball((x,1.612,.358),(.065,.072,.032),'ffedcc',0,20)
        ball((x-s*.006,1.614,.372),(.054,.066,.029),'55281a',3,20)
        ball((x-s*.006,1.619,.386),(.043,.052,.022),'25141a',3,20)
        ball((x-.018,1.647,.405),.0145,'fffefa')
        ball((x+.017,1.603,.407),.006,'fffbe7')
        if girl:
            for j in range(3):
                sweep([(s*(.179+j*.01),1.665-j*.011,.381),(s*(.214+j*.013),1.68-j*.009,.355)],.007,ink,0,6,4)
        use('Head')
    ball((0,1.533,.395),(.072 if girl else .09,.052 if girl else .064,.07 if girl else .09),'ed8666',0,24)
    # Curved smile painted on a shell fitted to the cheeks, with separate teeth and tongue.
    def mouth(width,a,b,c,gap):
        def v(u,t):
            x=(2*u-1)*width
            h=1.448+.029*(2*u-1)**2-(a+t*(b-a))*sin(pi*u)**.68
            return (x,h,zz(x,h)+gap),(u,t),c
        patch(5,24,0,v)
    mouth(.151,0,.108,'541821',.008)
    mouth(.133,.003,.026,'fff3d3',.012)
    mouth(.104,.063,.102,'fa8376',.015)
    sweep([(x,h,zz(x,h)+.007) for x,h in [(-.142,1.468),(-.096,1.37),(0,1.333),(.096,1.37),(.142,1.468)]],.009,'d37957')
    if not girl:
        for j in range(-13,14):
            f=j/13;x=f*.32;h=1.322+.163*f*f+.011*sin(j*3.8)
            z=zz(x,h)
            rope([(x,h+.052,z-.033),(x+.014,h+.014,z+.016),(x-.013,h-.058,z-.021),(x-.004,h-.088,z-.082)],.033,browns[j%4],4)
            rope([(x,h+.045,z-.008),(x-.009,h+.012,z+.051),(x+.005,h-.033,z+.029),(x-.011,h-.076,z-.023)],.009,browns[(j+1)%4],4)
        for s in [-1,1]:
            for k in range(3):
                rope([(s*.013,1.493,.401),(s*.061,1.505+k*.007,.397),(s*.127,1.484+k*.006,.373),(s*.169,1.46+k*.008,.35)],.017,browns[k])
            for k in range(6):
                a=.96+k*.085
                rope([(s*.35*sin(a),1.564,.04+.343*cos(a)),(s*.378*sin(a),1.483,.04+.36*cos(a)),(s*.35*sin(a),1.386,.045+.32*cos(a)),(s*.287,1.326,.172)],.029,browns[k%4])
def mane():
    use('Head')
    ball((0,1.63,-.076),(.433,.4,.382),hair,0,32)
    # Cabled locks. The lashes and cheek freckles must remain unobscured.
    def lock(path,r,i):
        width=lambda t:r*(.69+.38*sin(t*pi))*(1-.89*t**5)
        sweep(path,width,browns[i%4],4,10,4,109)
        # A finer ply winds around each lock, with an occasional loose fibre.
        P=spline(path,3)
        thin=[]
        for j,p in enumerate(P):
            t=j/(len(P)-1);a=18*t+i
            tangent=(P[min(j+1,len(P)-1)]-P[max(0,j-1)]).normalized()
            x=tangent.cross(V((0,1,.3))).normalized()
            thin.append(p+(x*cos(a)+tangent.cross(x)*sin(a))*width(t)*1.02)
        sweep(thin,lambda t:width(t)*.24,browns[(i+1)%4],4,5,1)
    for i in range(31):
        a=1.1+4.08*i/30
        pts=[]
        for j in range(8):
            t=j/7
            lat=.16+t*(1.5+.5*(-cos(a))+.12*sin(i*3))
            u=a+.085*sin(10*t+i)+t*.1
            h=1.61+.4*cos(lat)
            pts.append((.436*sin(lat)*sin(u),h,-.054+.415*sin(lat)*cos(u)-.045*t))
        lock(pts,.048+(i%3)*.006,i)
    for s in [-1,1]:
        for j in range(10):
            z=.329-j*.039;v=.012*sin(3*j)
            pts=[(.074,1.803+j*.018,.308-j*.028),(s*.11+.06,1.855+j*.012,z),
                 (s*.281,1.813+j*.009+v,z*.93),(s*.385,1.703+j*.013,z*.76),
                 (s*(.46+v),1.559+j*.025,z*.46),(s*.454,1.48+j*.023,z*.43)]
            if not girl and s<0:pts[-1]=(-.54-.042*sin(j*23),1.56+j*.033+.03*sin(j*5),z*.32)
            if s>0:pts[-1]=(.413+.02*sin(j*7),1.505+j*.028,z*.29)
            lock(pts,.046,j)
    if not girl:
        for j in range(9):
            k=j*.009
            lock([(.07,1.896,.125-k),(.134+k,2.014,.127-k),(.15+k,2.145,.09-k),(.036+k,2.218,.077-k),(-.073,2.16+k*.4,.086-k)],.025,j)
        for j in range(6):
            lock([(.13,1.827+j*.024,.276-j*.037),(-.034,1.834+j*.029,.341-j*.042),(-.251,1.747+j*.04,.289-j*.025),(-.417,1.696+j*.045,.176-j*.02),(-.487,1.755+j*.046,.13-j*.01)],.041,j)
    else:
        bone('Pony',(-.207,1.918,-.222),'Head')
        for j in range(26):
            a=tau*j/26
            k=.141*sin(a);v=.152*cos(a)
            bend=.105*cos(j*41);curl=.064*sin(j*19)
            lock([(-.182,1.898,-.19),(-.311+k*.47,2.064+v*.56,-.368),
                (-.486+k*.75,2.025+v,-.47+v*.4),(-.543+k,1.891+v,-.548+v),
                (-.567+k+curl,1.67+v+bend,-.528+v),(-.633+k+bend,1.569+v+bend,-.595+v+curl),
                (-.728+k+bend,1.626+v+bend+.115*sin(j*7),-.646+v+bend)],.049,j)
        use('Head')
        for s in [-1,1]:
            ball((-.284+s*.134,1.938+s*.084,.137),(.151,.106,.08),shirt,1,20,.51)
            ball((-.284+s*.177,1.948+s*.112,.127),(.07,.138,.09),'c21c24',1,18,.53)
        ball((-.284,1.944,.185),.086,'e6282d',1,18)
def clothes():
    use('Torso')
    ball((0,1.23,0),(.154,.18,.151),skin)
    if girl:
        profile([(.51,.02,.02),(.527,.444,.336),(.56,.459,.346),(.838,.335,.263),(1.055,.295,.229),(1.183,.218,.19),(1.22,.09,.1)],shirt,1)
        loop((0,.547,0),.441,.34,.029,'ad1925',1)
        for j in range(28):
            a=tau*j/28
            sweep([(.441*sin(u),.584,.346*cos(u)) for u in (a,a+.14)],.0055,'ffd590',0,5,1,0,False)
        ball((0,1.076,-.206),(.38,.204,.197),'ad1620',1,24)
        for s in [-1,1]:
            sweep([(0,1.055,.219),(s*.158,1.173,.23),(s*.312,1.222,.097),(s*.329,1.222,-.106),(s*.189,1.224,-.232),(0,1.21,-.277)],.081,'d42627',1,12,4,0,False)
            sweep([(s*.02,1.087,.224),(s*.028,.846,.261),(s*.032,.55,.338)],.022,'a61220',1,8,4)
            stitch([(s*.055,1.027,.232),(s*.06,.794,.278),(s*.062,.573,.346)])
        for y,z in [(.81,.283),(1.014,.246)]:
            for s in [-1,1]:
                ball((s*.105,y,z),(.035,.05,.027),'f9ad37')
                ball((s*.108,y,z+.025),.01,leather)
            sweep([(-.09,y,z+.025),(.09,y,z+.025)],.022,'ffcb6d',0,9,1,0,False)
    else:
        profile([(.57,.03,.03),(.62,.293,.203),(.81,.304,.243),(1.048,.286,.226),(1.172,.233,.174),(1.22,.137,.137)],shirt,1)
        loop((0,1.187,0),.201,.173,.082,shirt,1)
        profile([(.495,.086,.117),(.55,.29,.206),(.661,.32,.249),(.79,.305,.249),(.803,.26,.21)],denim,2)
        loop((0,.762,0),.31,.238,.027,denim,2)
        for s in [-1,1]:
            sweep([(s*.201,.837,.199),(s*.177,1.047,.207),(s*.174,1.168,.122),(s*.169,1.182,-.113),(s*.162,.77,-.22)],.043,denim,2,9,4)
            ball((s*.166,1.009,.252),(.039,.039,.022),'efac46',3)
        for w,h,ht,depth in [(.199,.744,1.012,.262),(.121,.799,.942,.291)]:
            def bib(u,t):
                x=(u*2-1)*w
                return (x,h+(ht-h)*t+.022*(1-t)*(2*u-1)**2,depth-1.24*x*x), (u,t),denim
            patch(6,18,2,bib)
            for t in [.076,.933]:stitch([bib(u,t)[0] for u in [0,.25,.5,.75,1]])
            for s in [-1,1]:stitch([bib(.5+.48*s,t)[0] for t in [0,.5,1]])
    # Satchel, folded flap, leather straps, brass hardware.
    for s in [-1,1]:
        sweep([(s*.238,.847,-.268),(s*.265,1.145,-.126),(s*.241,1.145,.137),(s*.26,1.021,.174),(s*.308,.856,.025),(s*.243,.823,-.269)],.042,leather,0,9,4)
        for a in [-1,1]:
            sweep([(s*.261+a*.039,1.002,.212),(s*.251+a*.039,1.063,.205)],.007,'e2a852',0,6,1,0,False)
            sweep([(s*.256-.044,1.033+a*.03,.21),(s*.256+.044,1.033+a*.03,.21)],.007,'e2a852',0,6,1,0,False)
    profile([(.631,.02,.01),(.64,.231,.098),(.698,.263,.143),(1.022,.237,.122),(1.095,.156,.074),(1.1,.02,.02)],leather,0,cz=-.334,power=.46)
    profile([(.904,.017,.02),(.931,.193,.056),(1.06,.224,.072),(1.101,.164,.053),(1.102,.02,.021)],'9a5029',0,cz=-.42,power=.51)
    for s in [-1,1]:
        ball((s*.123,.789,-.47),(.108,.099,.044),'a25a2e')
        ball((s*.123,.814,-.513),.018,'f0ae47')
        stitch([(s*.207,.7,-.461),(s*.222,.769,-.449),(s*.211,.991,-.447)])
    # Personal felt badges. Both motifs recur on the satchel and at the front.
    def badge(x,y,z,r,front):
        s=1 if front else -1
        def local(a,b,h): return x+a*r,y+b*r,z+s*h*r
        ball(local(0,0,0),(r,r,r*.22),'ffbe52',3,24)
        ball(local(0,0,.11),(r*.91,r*.91,r*.2),'0a5064' if not girl else '632446',1,24)
        def thread(pts,w,color):
            sweep([local(a,b,.34) for a,b in pts],w*r,color,0,8,1,0,False)
        if girl:
            thread([(0,-.2),(-.14,-.44),(.09,-.6),(.26,-.52)],.052,'fff5c4')
            for dx,color in [(-1,'ff6745'),(1,'ffeb76')]:
                # Raised triangular panels with a folded seam at the centre.
                def panel(u,t):
                    v=u if dx*s>0 else 1-u
                    return local(dx*.57*v, (.84*t-.39*(1-t))*(1-v)+.27*v,.46-v*.105), (u,t),color
                patch(3,4,3,panel)
        else:
            thread([(0,-.72),(0,.5)],.053,'ffe79b')
            for h in [-.31,.02,.34]:
                for dx in [-1,1]:
                    ball(local(dx*.23,h,.34),(.129*r,.263*r,.095*r),'ffce48',3,10,-dx*.75)
            ball(local(0,.58,.34),(.119*r,.2*r,.097*r),'fff3bb',3)
    badge(0,.946,-.521,.145,False)
    if girl:
        use('Head')
        badge(-.284,1.945,.266,.086,True)
    else:
        badge(0,.887,.299,.088,True)
def limbs():
    for s in [-1,1]:
        suffix=str(s)
        bone('Arm'+suffix,(s*.275,1.059,0))
        profile([(.799,.04,.04),(.836,.119,.12),(.96,.134,.134),(1.07,.134,.125),(1.145,.084,.086),(1.161,.005,.005)],shirt,1,s*.309,n=20)
        bone('Elbow'+suffix,(s*.319,.88,0),'Arm'+suffix)
        profile([(.641,.094,.094),(.69,.127,.13),(.846,.119,.124),(.904,.08,.09)],shirt,1,s*.322,n=20)
        loop((s*.323,.692,0),.116,.116,.04,shirt,1)
        ball((s*.319,.873,0),(.117,.09,.116),shirt,1)
        ball((s*.322,.574,.014),(.102,.123,.098),skin,0,18)
        for j in range(3):ball((s*.314,.52+j*.006,.063-j*.049),(.088,.055,.043),skin)
        ball((s*.262,.583,.089),(.052,.067,.046),skin)
        x=s*.166
        bone('Leg'+suffix,(x,.609,0))
        r=.087 if girl else .147
        profile([(.327,r*.94,r),(.386,r,r),(.587,r*1.03,r*1.07),(.66,r*.78,r*.81),(.704,.022,.024)],ivory if girl else denim,1 if girl else 2,x,n=20)
        bone('Knee'+suffix,(x,.37,0),'Leg'+suffix)
        ball((x,.365,0),(r*.99,r*.9,r),ivory if girl else denim,1 if girl else 2)
        profile([(.187,r*.9,r),(.26,r,r),(.378,r,r*1.02),(.421,r*.67,r*.76)],ivory if girl else denim,1 if girl else 2,x,n=20)
        if not girl:
            loop((x,.306,0),.126,.135,.036,'ccb08b',2)
            if s<0:
                use('Leg'+suffix)
                ball((x,.449,.144),(.082,.079,.012),'d3955d',2,16)
                for j in range(14):
                    a=tau*j/14
                    sweep([(x+sin(a)*q,.449+cos(a)*q,.151) for q in (.064,.094)],.005,ivory,0,5,1,0,False)
        bone('Foot'+suffix,(x,.157,0),'Knee'+suffix)
        profile([(.008,.017,.032),(.01,.137,.19),(.062,.142,.194),(.067,.126,.172)],'4e2718',0,x,.047,n=20,power=.76)
        profile([(.042,.139,.187,.05),(.087,.142,.19,.049),(.129,.121,.165,.037),(.165,.111,.129,.005),(.256,.115,.118),(.261,.038,.036)],leather,0,x,n=24,power=.84)
        loop((x,.061,.052),.14,.193,.009,'d29142')
        loop((x,.233,0),.114,.116,.018,'673419')
        for j in [0,1]:
            for k in [-1,1]:
                h=.147+.041*j
                sweep([(x+k*.07,h,.123),(x,h+.025,.145),(x-k*.07,h+.047,.115)],.009,'ffbd4a',0,6,3,0,False)
                ball((x+k*.074,h,.12),.014,'ce8726')
def occlusion(mesh):
    # Short rays preserve movement at the joints while deepening seams and folded cloth.
    tree=BVHTree.FromPolygons(verts,faces)
    directions=[V((cos(i*2.4)*sqrt(1-h*h),sin(i*2.4)*sqrt(1-h*h),h))
        for i,h in enumerate([(i+.5)/8-1 for i in range(16)])]
    for j,v in enumerate(mesh.vertices):
        normal=v.normal
        p=v.co+normal*.002
        total=0
        for ray in directions:
            weight=normal.dot(ray)
            if weight<.04:continue
            hit=tree.ray_cast(p,ray,.085)[3]
            if hit is not None:total+=(1-hit/.085)*weight
        shade=max(.38,1-total*.16)
        r,g,b,_=cols[j]
        cols[j]=(r*shade,g*shade**1.11,b*shade**1.24,1.)

def finish(name):
    mesh=bpy.data.meshes.new(name+'Textiles')
    mesh.from_pydata(verts,[],faces)
    occlusion(mesh)
    mesh.polygons.foreach_set('material_index',mats)
    mesh.polygons.foreach_set('use_smooth',[True]*len(mats))
    uv=mesh.uv_layers.new(name='FabricUV')
    uv.data.foreach_set('uv',[k for f in faces for v in f for k in tex[v]])
    col=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    col.data.foreach_set('color',[x for c in cols for x in c])
    mesh.color_attributes.active_color=col
    obj=bpy.data.objects.new(name+'Doll',mesh)
    bpy.context.collection.objects.link(obj)
    for i,kind in enumerate(['Felt','Knit','Denim','Polish','Yarn']):
        mat=bpy.data.materials.new(kind)
        mat.use_nodes=True
        nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
        bs.inputs['Roughness'].default_value=.32 if i==3 else .84
        vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color'
        vc.location=(-650,170)
        nt.links.new(vc.outputs[0],bs.inputs['Base Color'])
        mesh.materials.append(mat)
    rig=bpy.data.armatures.new('Puppet')
    arm=bpy.data.objects.new(name,rig)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for key,(p,parent) in bones.items():
        b=rig.edit_bones.new(key)
        b.head=blender(p);b.tail=V(b.head)+V((0,0,.098))
        if parent:b.parent=rig.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.parent=arm
    for bone,ids in weights.items():
        vg=obj.vertex_groups.new(name=bone);vg.add(ids,1,'REPLACE')
    mod=obj.modifiers.new('Joints','ARMATURE');mod.object=arm
    # A gentle relaxed stance, the runtime adds gait and contextual poses.
    for s in [-1,1]:
        a=arm.pose.bones['Arm'+str(s)]
        a.rotation_mode='XYZ';a.rotation_euler.z=s*.39
    arm.show_in_front=False
    rig.display_type='STICK'
    bpy.context.scene.render.fps=30
    bpy.context.scene.frame_end=36
    bpy.context.scene.view_settings.view_transform='Standard'
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.color_type='VERTEX';v.overlay.show_overlays=False
            v.region_3d.view_distance=3.18;v.region_3d.view_location=(0,0,1.11)
            v.region_3d.view_rotation=(.769,.63,.068,.082)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out.parent/'models'/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_rest_position_armature=True)
    print('PUPPET',name,len(verts),len(faces)*2,len(bones))
for girl in [False,True]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts=[];tex=[];faces=[];mats=[];cols=[];bones={};weights={}
    hair='64341c' if girl else '4c2314'
    browns=['793a19','8c451e','5f2914','914d27'] if girl else ['6b3419','4d2414','713816','582611']
    skin='ffbd89';shirt='d91e2a' if girl else 'f9a009'
    denim='275978';leather='8c4826';ivory='ffe0af';ink='391b16'
    bone('Torso',(0,.62,0),None)
    face();mane();clothes();limbs()
    finish('Xiaoman' if girl else 'Damai')

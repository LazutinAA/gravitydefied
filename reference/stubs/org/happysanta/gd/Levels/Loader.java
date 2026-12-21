package org.happysanta.gd.Levels;
import org.happysanta.gd.Game.GameView;
import org.happysanta.gd.Game.Physics;
import org.happysanta.gd.Menu.SimpleMenuElement;
import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;
import java.util.ArrayList;

public class Loader {
 public static final class Level {
  public int[][] points;
  public int pointsCount,startX,startY,finishX,m_gotoI,m_forI;
  Level(int sx,int sy,int fx,int[][] p){startX=sx;startY=sy;finishX=fx;points=p;pointsCount=p.length;
   for(int i=0;i<p.length;i++){if(m_gotoI==0&&p[i][0]>sx)m_gotoI=i+1;if(m_forI==0&&p[i][0]>fx)m_forI=i;}
  }
  public void _aIIV(int a,int b){}
  public void _aIIV(int a,int b,int c){}
 }
 public final Level levels;
 public int m_eI,m_dI;
 private final int[][] m_saaI;
 private final int[] m_haI=new int[3],m_vaI=new int[3];
 private int m_eaI=0,m_faI=0,m_aI=0,m_kI=0;
 private boolean perspectiveEnabled=true;
 private final int rawStartX,rawStartY;
 private Loader(int sx,int sy,int fx,int[][] points){
  rawStartX=sx<<1;rawStartY=sy<<1;levels=new Level(sx,sy,fx,points);
  for(int j=0;j<3;j++){
   int r=(Physics.m_foraI[j]+19660)>>1;
   int inner=(Physics.m_foraI[j]-19660)>>1;
   m_haI[j]=(int)((long)r*r>>16);m_vaI[j]=(int)((long)inner*inner>>16);
  }
  m_saaI=new int[points.length][2];
  for(int k=0;k<points.length;k++){
   int dx=points[(k+1)%points.length][0]-points[k][0];
   int dy=points[(k+1)%points.length][1]-points[k][1];
   int normalLength=Physics._doIII(-dy,dx);
   m_saaI[k][0]=(int)(((long)(-dy)<<32)/(long)normalLength>>16);
   m_saaI[k][1]=(int)(((long)dx<<32)/(long)normalLength>>16);
  }
  m_aI=points[0][0];m_kI=points[0][0];m_faI=0;m_eaI=0;
 }
 public Loader(int rawX,int rawY){rawStartX=rawX;rawStartY=rawY;levels=new Level(0,0,0,new int[0][2]);m_saaI=new int[0][2];}
 public static Loader flat(int rawX,int rawY){
  int[][] points={{0x80000,0x140000},{0x100000,0x140000},{0x180000,0x140000},{0x200000,0x140000},{0x280000,0x140000},{0x300000,0x140000}};
  return new Loader(rawX>>1,rawY>>1,0x280000,points);
 }
 public static Loader slope(int rawX,int rawY){
  int[][] points={{0x80000,0x150000},{0x100000,0x148000},{0x180000,0x140000},{0x200000,0x138000},{0x280000,0x130000},{0x300000,0x128000}};
  return new Loader(rawX>>1,rawY>>1,0x280000,points);
 }
 public static Loader curve(int rawX,int rawY){
  int[][] points={{0x80000,0x150000},{0x100000,0x148000},{0x180000,0x138000},{0x200000,0x130000},{0x280000,0x138000},{0x300000,0x148000}};
  return new Loader(rawX>>1,rawY>>1,0x280000,points);
 }
 public static Loader original(){
  try(BufferedReader reader=new BufferedReader(new FileReader("reference/fixtures/original-track-0.csv"))){
   String[] header=reader.readLine().split(",");
   int sx=Integer.parseInt(header[0]),sy=Integer.parseInt(header[1]),fx=Integer.parseInt(header[2]);
   ArrayList<int[]> values=new ArrayList<>();
   String line;
   while((line=reader.readLine())!=null){String[] pair=line.split(",");values.add(new int[]{Integer.parseInt(pair[0]),Integer.parseInt(pair[1])});}
   return new Loader(sx,sy,fx,values.toArray(new int[0][]));
  }catch(IOException error){throw new RuntimeException(error);}
 }
 public int _newvI(){return levels.pointsCount==0?rawStartX:levels.startX<<1;}
 public int _avI(){return levels.pointsCount==0?rawStartY:levels.startY<<1;}
 public void _ifIIV(int a,int b){}
 public int _intvI(){return levels.pointsCount<2?Integer.MIN_VALUE:levels.points[levels.m_gotoI][0]<<1;}
 public int _dovI(){return levels.pointsCount<2?Integer.MAX_VALUE:levels.points[levels.m_forI][0]<<1;}
 public void _aIIV(int j,int k,int y){
  if(levels.pointsCount<2)return;
  levels._aIIV((j+0x18000)>>1,(k-0x18000)>>1,y>>1);
  k>>=1;j>>=1;
  m_faI=m_faI>=levels.pointsCount-1?levels.pointsCount-1:m_faI;
  m_eaI=m_eaI>=0?m_eaI:0;
  if(k>m_kI){
   while(m_faI<levels.pointsCount-1&&k>levels.points[++m_faI][0]){}
  }else if(j<m_aI){
   while(m_eaI>0&&j<levels.points[--m_eaI][0]){}
  }else{
   while(m_eaI<levels.pointsCount-1&&j>levels.points[++m_eaI][0]){}
   if(m_eaI>0)m_eaI--;
   while(m_faI>0&&k<levels.points[--m_faI][0]){}
   m_faI=m_faI+1>=levels.pointsCount-1?levels.pointsCount-1:m_faI+1;
  }
  m_aI=levels.points[m_eaI][0];m_kI=levels.points[m_faI][0];
 }
 public int _anvI(SimpleMenuElement n,int kind){
  if(levels.pointsCount<2)return 2;
  int nearCount=0,sumX=0,sumY=0;byte result=2;
  int x=n.x>>1,y=n.y>>1;if(perspectiveEnabled)y-=0x10000;
  for(int i=m_eaI;i<m_faI;i++){
   int ax=levels.points[i][0],ay=levels.points[i][1],bx=levels.points[i+1][0],by=levels.points[i+1][1];
   if(x-m_haI[kind]>bx||x+m_haI[kind]<ax)continue;
   int dx=ax-bx,dy=ay-by;
   int d=(int)((long)dx*dx>>16)+(int)((long)dy*dy>>16);
   int projection=(int)((long)(x-ax)*(-dx)>>16)+(int)((long)(y-ay)*(-dy)>>16);
   int u;
   if((d>=0?d:-d)>=3)u=(int)(((long)projection<<32)/(long)d>>16);
   else u=(projection<=0?-1:1)*(d<=0?-1:1)*0x7fffffff;
   if(u<0)u=0;if(u>0x10000)u=0x10000;
   int px=ax+(int)((long)u*(-dx)>>16),py=ay+(int)((long)u*(-dy)>>16);
   int ex=x-px,ey=y-py;
   long distance=((long)ex*ex>>16)+((long)ey*ey>>16);
   byte type=distance<(long)m_haI[kind]?(distance>=(long)m_vaI[kind]?(byte)1:(byte)0):(byte)2;
   int approach=(int)((long)m_saaI[i][0]*n.m_eI>>16)+(int)((long)m_saaI[i][1]*n.m_dI>>16);
   if(type==0&&approach<0){m_eI=m_saaI[i][0];m_dI=m_saaI[i][1];return 0;}
   if(type!=1||approach>=0)continue;
   nearCount++;result=1;
   if(nearCount==1){sumX=m_saaI[i][0];sumY=m_saaI[i][1];}
   else{sumX+=m_saaI[i][0];sumY+=m_saaI[i][1];}
  }
  if(result==1){
   if((int)((long)sumX*n.m_eI>>16)+(int)((long)sumY*n.m_dI>>16)>=0)return 2;
   m_eI=sumX;m_dI=sumY;
  }
  return result;
 }
 public int _aII(int x){return 0;}
 public void _aiIV(GameView view,int x,int y){}
 public void _aiV(GameView view){}
 public boolean isPerspectiveEnabled(){return perspectiveEnabled;}
}
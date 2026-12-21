package org.happysanta.gd.Game;
import org.happysanta.gd.Helpers;
import org.happysanta.gd.Levels.Loader;
public final class ReferenceMain {
 public static void main(String[] args) throws Exception{
  int league=Integer.parseInt(args[0]);
  int ticks=Integer.parseInt(args[1]);
  int sx=(int)Long.decode(args[2]).longValue();
  int sy=(int)Long.decode(args[3]).longValue();
  Loader loader=args.length>4&&"flat".equals(args[4])?Loader.flat(sx,sy):args.length>4&&"slope".equals(args[4])?Loader.slope(sx,sy):args.length>4&&"curve".equals(args[4])?Loader.curve(sx,sy):args.length>4&&"original".equals(args[4])?Loader.original():new Loader(sx,sy);
  Helpers.setLevelLoader(loader);
  Physics physics=new Physics(loader);
  physics._byteIV(1);
  physics.setLeague(league);
  int result=0,completed=0;
  for(int i=0;i<ticks;i++){
   int phase=args.length>5?Integer.parseInt(args[5]):ticks/3;
   int throttle=i<phase?1:i<phase*2?0:-1;
   int steering=i<phase?0:i<phase*2?1:-1;
   physics._aIIV(throttle,steering);
   result=physics._dovI();
   completed++;
   physics._charvV();
   physics._voidvV();
   if(result==1||result==2||result==3||result==5)break;
  }
  var field=Physics.class.getDeclaredField("m_vaI");field.setAccessible(true);int slot=field.getInt(physics);
  System.out.print("{\"league\":"+league+",\"ticks\":"+completed+",\"result\":"+result+",\"slot\":"+slot+",\"nodes\":[");
  for(int i=0;i<6;i++){
   if(i>0)System.out.print(",");
   var n=physics.m_Hak[i].m_ifan[slot];
   System.out.print("{\"x\":"+n.x+",\"y\":"+n.y+",\"vx\":"+n.m_eI+",\"vy\":"+n.m_dI+",\"angle\":"+n.m_bI+",\"spin\":"+n.m_gotoI+"}");
  }
  System.out.println("]}");
  if(args.length>6&&"debug".equals(args[6])){
   var contact=Physics.class.getDeclaredField("m_xaI");contact.setAccessible(true);
   var head=Physics.class.getDeclaredField("m_mZ");head.setAccessible(true);
   var front=Physics.class.getDeclaredField("m_NZ");front.setAccessible(true);
   System.out.println("DEBUG contactBody="+contact.getInt(physics)+" head="+head.getBoolean(physics)+" front="+front.getBoolean(physics));
  }
 }
}
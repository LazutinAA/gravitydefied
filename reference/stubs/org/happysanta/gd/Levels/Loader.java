package org.happysanta.gd.Levels;
import org.happysanta.gd.Game.GameView;
import org.happysanta.gd.Menu.SimpleMenuElement;
public class Loader {
 public static final class Level { public void _aIIV(int a,int b){} }
 public final Level levels=new Level();
 public int m_eI,m_dI;
 private final int startX,startY;
 public Loader(int x,int y){startX=x;startY=y;}
 public int _newvI(){return startX;}
 public int _avI(){return startY;}
 public void _ifIIV(int a,int b){}
 public int _intvI(){return Integer.MIN_VALUE;}
 public int _dovI(){return Integer.MAX_VALUE;}
 public void _aIIV(int a,int b,int c){}
 public int _anvI(SimpleMenuElement node,int kind){m_eI=0;m_dI=0;return 2;}
 public int _aII(int x){return 0;}
 public void _aiIV(GameView view,int x,int y){}
 public void _aiV(GameView view){}
 public boolean isPerspectiveEnabled(){return false;}
}
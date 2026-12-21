package org.happysanta.gd;
import org.happysanta.gd.Levels.Loader;
public final class Helpers {
 private static Loader loader;
 private static final GDActivity activity=new GDActivity();
 public static void setLevelLoader(Loader value){loader=value;}
 public static Loader getLevelLoader(){return loader;}
 public static GDActivity getGDActivity(){return activity;}
}
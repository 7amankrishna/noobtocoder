import com.sun.source.tree.*;
import com.sun.source.util.JavacTask;
import java.net.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import javax.lang.model.element.Modifier;
import javax.tools.*;

/** Single source unit. Let javac parse the package and class declarations. */
public final class Compile {
    public static void main(String[] args) throws Exception {
        var compiler=ToolProvider.getSystemJavaCompiler();
        var errors=new DiagnosticCollector<JavaFileObject>();
        String source=Files.readString(Path.of("Main.java"));
        var file=new SimpleJavaFileObject(URI.create("string:///Main.java"),JavaFileObject.Kind.SOURCE) {
            public CharSequence getCharContent(boolean ignore){return source;}
            public boolean isNameCompatible(String name,JavaFileObject.Kind kind){return kind==getKind();}
        };
        try(var manager=compiler.getStandardFileManager(errors,Locale.ROOT,StandardCharsets.UTF_8)){
            var options=List.of("-proc:none","-encoding","UTF-8","-g","-d","/tmp","-classpath","/tmp");
            List<JavaFileObject> sources=new ArrayList<>();
            sources.add(file);
            try(var paths=Files.list(Path.of("/tmp"))){
                var extra=paths.filter(p->p.toString().endsWith(".java")&&!p.endsWith("Main.java")).sorted().toList();
                manager.getJavaFileObjectsFromPaths(extra).forEach(sources::add);
            }
            JavacTask task=(JavacTask)compiler.getTask(null,manager,errors,options,null,sources);
            var targets=new ArrayList<String>();
            for(var unit:task.parse()){
                if(!unit.getSourceFile().getName().endsWith("/Main.java"))continue;
                String pkg=unit.getPackageName()==null?"":unit.getPackageName()+".";
                for(var decl:unit.getTypeDecls()){
                    if(decl instanceof ClassTree type){
                        String name=pkg+type.getSimpleName();
                        if(type.getModifiers().getFlags().contains(Modifier.PUBLIC))targets.add(0,name);
                        else targets.add(name);
                    }
                }
            }
            task.analyze();
            task.generate();
            boolean bad=false;
            for(var d:errors.getDiagnostics()){
                System.err.println(d);
                if(d.getKind()==Diagnostic.Kind.ERROR)bad=true;
            }
            if(bad)System.exit(65);
            try(var loader=new URLClassLoader(new URL[]{Path.of("/tmp").toUri().toURL()}, ClassLoader.getPlatformClassLoader())){
                for(String name:targets){
                    try{
                        Class<?> candidate=Class.forName(name,false,loader);
                        var main=candidate.getMethod("main",String[].class);
                        if(java.lang.reflect.Modifier.isStatic(main.getModifiers()) && main.getReturnType()==Void.TYPE){
                            Files.writeString(Path.of("entry"),name);
                            return;
                        }
                    }catch(NoSuchMethodException ignored){}
                }
            }
            System.err.println("No public static void main(String[] args) entry point in this source file.");
            System.exit(65);
        }
    }
}

import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.*;

// Both the observer and the target run inside a disposable, network-isolated job.
class LensTarget {
    public static void main(String[] args) throws Exception {
        System.setIn(new FileInputStream("input"));
        System.setOut(new PrintStream("tape", StandardCharsets.UTF_8));
        try {
            Class<?> c = Class.forName(java.nio.file.Files.readString(java.nio.file.Path.of("entry")));
            var method=c.getMethod("main", String[].class);
            method.setAccessible(true);
            method.invoke(null, (Object)new String[0]);
        } catch (Throwable x) {
            Throwable cause=x.getCause()==null?x:x.getCause();
            cause.printStackTrace(System.err);
            System.exit(1);
        }
    }
}

public class LensTrace {
    static String target;
    static boolean capped=false;
    static int line=1, offset=0, steps=0, size=0;
    static String q(String s) {
        var b=new StringBuilder("\"");
        for(char c:s.toCharArray()){
            if(c<32 || c>126)b.append(String.format("\\u%04x",(int)c));
            else {if(c=='"' || c=='\\')b.append('\\');b.append(c);}
        }
        return b.append('"').toString();
    }
    static String display(Value v,int depth) {
        if(v==null)return "null";
        if(v instanceof StringReference s){
            String str=s.value();return q(str.substring(0,Math.min(160,str.length())));
        }
        if(v instanceof ArrayReference a && depth<2 && a.length()<=24){
            return a.getValues().stream().map(x->display(x,depth+1)).collect(Collectors.joining(",","[","]"));
        }
        if(v instanceof ObjectReference o)return q(o.referenceType().name()+" #"+o.uniqueID());
        if(v instanceof IntegerValue || v instanceof ShortValue || v instanceof ByteValue || v instanceof BooleanValue)return v.toString();
        return q(v.toString());
    }
    static void emit(String frames,String kind,String detail) throws Exception {
        byte[] data=new byte[8193];
        int got;
        try(RandomAccessFile tape=new RandomAccessFile("tape","r")){
            tape.seek(offset);got=Math.max(0,tape.read(data));offset+=got;
        }
        if(offset>8192){
            System.out.println("[1,[],\"\",\"error\",\"Java output limit reached\"]");
            System.exit(0);
        }
        if(++steps>=475||size>340000)capped=true;
        String delta=new String(data,0,got,StandardCharsets.UTF_8);
        String s="["+line+","+frames+","+q(delta)+","+q(kind)+","+q(detail)+"]";
        size+=s.length();
        System.out.println(s);
    }
    static void observe(BreakpointEvent hit) throws Exception {
        line=hit.location().lineNumber();
        var stack=new ArrayList<String>();
        for(StackFrame f:hit.thread().frames()){
            String type=f.location().declaringType().name();
            if(!(type.equals(target)||type.startsWith(target+"$")))continue;
            var vars=new StringJoiner(",","{","}");
            try {
                int n=0;
                for(LocalVariable v:f.visibleVariables()){
                    if(++n>24)break;
                    vars.add(q(v.name())+":"+display(f.getValue(v),0));
                }
                if(f.thisObject()!=null)vars.add("\"this\":"+display(f.thisObject(),0));
            } catch(AbsentInformationException ignored){}
            stack.add(0,"["+q(f.location().method().name())+","+vars+"]");
            if(stack.size()==24)break;
        }
        emit("["+String.join(",",stack)+"]","line","Before this source location · JDI locals");
    }
    public static void main(String[] args) throws Exception {
        var connector=Bootstrap.virtualMachineManager().defaultConnector();
        var opts=connector.defaultArguments();
        opts.get("main").setValue("LensTarget");
        opts.get("options").setValue("-cp /opt/runner:/tmp -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -Xmx80m");
        VirtualMachine vm=connector.launch(opts);
        var mgr=vm.eventRequestManager();
        var prepare=mgr.createClassPrepareRequest();
        target=java.nio.file.Files.readString(java.nio.file.Path.of("entry"));
        prepare.addClassFilter(target+"*");
        prepare.enable();
        try {
            boolean finished=false;
            while(!finished){
                EventSet set=vm.eventQueue().remove(5000);
                if(set==null)throw new IOException("Java trace timed out");
                for(Event event:set){
                    if(event instanceof ClassPrepareEvent loaded){
                        try {
                            for(Location loc:loaded.referenceType().allLineLocations()){
                                if(loc.lineNumber()>0)mgr.createBreakpointRequest(loc).enable();
                            }
                        } catch(AbsentInformationException noLines) {
                            // Synthetic classes such as lambda implementations have no source map.
                        }
                    }
                    if(event instanceof BreakpointEvent bp && !capped){
                        observe(bp);
                        if(capped){
                            mgr.deleteAllBreakpoints();
                            prepare.disable();
                        }
                    }
                    if(event instanceof VMDeathEvent || event instanceof VMDisconnectEvent)finished=true;
                }
                if(!finished)set.resume();
            }
        } catch(VMDisconnectedException ignored){}
        int status=vm.process().waitFor();
        emit("[]",status==0?"end":"error",status==0?(capped?"Partial trace · snapshot limit reached. Execution continued.":"Program finished"):"Java exit "+status+" · "+new String(vm.process().getErrorStream().readNBytes(512),StandardCharsets.UTF_8));
    }
}

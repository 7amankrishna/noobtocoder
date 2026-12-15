import {lesson,lessons,type Lang} from './model'
export const notes:Record<Lang,string[]>={
 python:[
 'Python executes top-level statements in order. print adds a newline unless you supply end.',
 'A name binds to an object. Assigning another value rebinds the name, even when the new object has a different type.',
 'The colon starts a suite. Indentation decides which statements run together. Try elif before else.',
 'range stops before its second argument. The name i remains bound after a nonempty loop.',
 'Lists hold references. Another name bound to data sees the same changes to its cells.',
 'Each def creates a function. Every invocation binds its own local n. A return resumes the caller.',
 'An index here stands in for a link. A Python object could instead hold a reference to another node.',
 'A real Python list can grow with append and shrink with pop. This fixed list lets you see the stack top.',
 'A negative index usually counts from the end of a Python list. Check the sentinel before indexing.',
 'A for loop can also visit values directly. Here we need positions, so we iterate over indices.',
 'The loop limit shrinks after each pass. Python can also swap two values using simultaneous assignment outside this teaching subset.'
 ],
 java:[
 'The JDK compiles Main.java to bytecode. The JVM runs main. System.out.println sends a line to standard output.',
 'An int is a 32-bit signed primitive. Assignment copies its value. The teaching engine does not simulate overflow.',
 'A Java if requires a boolean expression. A number alone cannot serve as a condition.',
 'The initializer runs once. The update runs after each body. In Java the declared loop variable is scoped to the loop.',
 'int[] is a reference to an array object. Each cell holds an int. A bad index raises an exception.',
 'A static method needs no instance. Calls receive a copy of the argument value in a new frame.',
 'The indices stand in for object references. Real Java nodes commonly use null to end the chain.',
 'A fixed-size array needs a capacity check. ArrayDeque is a standard alternative that grows as needed.',
 'left and right refer to arrays. Each child index identifies an entry in data. Keep the three lengths consistent.',
 'break exits the closest loop. In Java you can replace the fixed length with data.length.',
 'Comparing int values uses their numeric order. Reference types may require a comparator instead.'
 ],
 c:[
 'The preprocessor includes declarations from stdio.h. A compiler and linker produce a program whose main returns a status.',
 'A declaration gives storage a type. Initialize each local int before you read it. Signed overflow has undefined behavior.',
 'A comparison yields 0 or 1 in C. Zero is false and any nonzero scalar condition is true.',
 'The for update runs after the body. A counter declared in this header goes out of scope after the loop.',
 'The four int cells are contiguous. Index 4 is outside this array. Native C need not report an invalid access.',
 'Arguments are passed by value. Each call has its own n. Deep recursion consumes finite stack space.',
 'This example stores indices instead of addresses. A struct node can hold a pointer to the next node, ending in NULL.',
 'count tracks occupied cells. Reading after decrement is safe only when count was positive.',
 'Check that child indices are nonnegative before indexing. C does not automatically check array bounds.',
 'An array passed to a function usually decays to a pointer. Supply the length separately.',
 'Swapping overwrites two int cells. Save one before changing either. The final loop uses printf to format each result.'
 ],
 cpp:[
 'The iostream header declares standard streams. The insertion operator sends a value to cout. endl also flushes the stream.',
 'Each int has a declared type and lifetime. A reference can alias an object, while copying an int gives an independent value.',
 'The comparison yields bool. Braces group statements. An else belongs to the closest unmatched if.',
 'The update expression increments the counter after the body. A range-based loop is another option in native C++.',
 'This built-in array has fixed size. A vector can resize, but growing it may invalidate stored iterators.',
 'The argument here is passed by value. The return expression waits for the deeper invocation before multiplying.',
 'Indices let this example avoid owning raw pointers. A native linked chain could give ownership of the next node to a smart pointer.',
 'The last used position is count minus one. A standard stack separates reading top from removing it with pop.',
 'The representation is independent of allocation. Owned child objects could instead be managed using RAII.',
 'The first match ends the loop. In native code std::find returns an iterator or the end sentinel.',
 'This sort makes repeated neighboring comparisons. Native std::sort accepts a pair of iterators and an optional ordering rule.'
 ]
}
export const startCode:Record<Lang,string>={
 python:'total = 0\n\nfor i in range(1, 6):\n    total = total + i\n    print(total)',
 java:'public class Main {\n    public static void main(String[] args) {\n        int total = 0;\n        for (int i = 1; i <= 5; i++) {\n            total = total + i;\n            System.out.println(total);\n        }\n    }\n}',
 c:'#include <stdio.h>\n\nint main() {\n    int total = 0;\n    for (int i = 1; i <= 5; i++) {\n        total = total + i;\n        printf("%d\\n", total);\n    }\n    return 0;\n}',
 cpp:'#include <iostream>\nusing namespace std;\n\nint main() {\n    int total = 0;\n    for (int i = 1; i <= 5; i++) {\n        total = total + i;\n        cout << total << endl;\n    }\n    return 0;\n}'
}
export const topics=[...lessons.map(a=>a[0]),'Running totals','Integer division','Counting down','Nested loops','Remainders','Early exit','String length & indexing']
export function example(l:Lang,i:number){
 if(i<11)return lesson(l,i)
 if(i===11)return startCode[l]
 const p=l==='python',j=l==='java',c=l==='c'
 const out=(v:string)=>p?'print('+v+')':j?'System.out.println('+v+');':c?'printf("%d\\n", '+v+');':'cout << '+v+' << endl;'
 const put=(v:string)=>p?'x = '+v:'int x = '+v+';'
 if(i===14)return lesson(l,0,1,4)
 const fragment=[
  [put('17'),out(p?'x // 3':'x / 3')],
  [put('3'),p?'while x > 0:':'while (x > 0) {','    '+out('x'),p?'    x -= 1':'    x--;',''+(p?'':'}')],
  [],
  [put('17'),out('x % 5')],
  [put('0'),p?'while x < 8:':'while (x < 8) {',p?'    x += 1':'    x++;',p?'    if x == 3:':'    if (x == 3) {',p?'        break':'        break;',...(p?[]:['    }']),'    '+out('x'),...(p?[]:['}'])],
  p?['word = "code"','print(len(word))','print(word[1])']:j?['String word = "code";','System.out.println(word.length());','System.out.println(word.charAt(1));']:c?['char word[5] = "code";','printf("%c\\n", word[1]);']:['string word = "code";','cout << word[1] << endl;']
 ][i-12]
 if(p)return fragment.join('\n').trim()
 const prefix=j?'public class Main {\n    public static void main(String[] args) {':(c?'#include <stdio.h>':'#include <iostream>\nusing namespace std;')+'\nint main() {'
 return prefix+'\n'+fragment.map(s=>(j?'        ':'    ')+s).join('\n')+(j?'\n    }\n}':'\n    return 0;\n}')
}
export function guidance(l:Lang,i:number){
 if(i<11)return [notes[l][i],...lessons[i].slice(2)]
 return [
 ['Printing inside the loop shows each partial sum. Moving the print after the loop shows only the final total.','Change the upper limit.','Trace the third total.','Print only the final sum.'],
 [l==='python'?'// rounds down. Plain / produces a floating point result.':'Two integer operands divide toward zero. Keep both operands integral.','Change 17 to 18.','Try a negative dividend.','Find two positive values whose quotient is 4.'],
 ['A while loop checks its condition before entering. Subtracting one eventually makes the condition false.','Start at 5.','Try starting at zero.','Count down in steps of two.'],
 ['The outer loop controls the row. Each inner pass adds one star. A separate print ends the line.','Use a different symbol.','Try three rows.','Make every row equally wide.'],
 [l==='python'?'The remainder has the sign of the divisor.':'Integer remainder follows the dividend’s sign.','Try 20.','Watch what happens at a multiple of 5.','Detect even numbers using the remainder.'],
 ['break immediately exits the innermost loop. Check which statements come before the exit.','Change the stop value to 5.','Print before checking the condition.','Stop after printing 4.'],
 [{python:'len counts code points. Indexing returns a one-character string.',java:'String.length counts UTF-16 code units. charAt uses a zero-based index.',c:'A C string ends with a zero byte. Reserve five cells for four letters and the terminator.',cpp:'std::string manages its storage. Indexing returns a character at a zero-based position.'}[l],'Choose another letter.','Read the first character.','Print the letters in reverse.']
 ][i-11]
}

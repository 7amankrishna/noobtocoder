const lessons=[
 ['First instructions','A program follows instructions in order. Run to the end or step through each print.','Swap the lines.','Print your name twice.','Make the second line print 7.'],
 ['Variables & arithmetic','A name keeps a value. Read a and b before storing their sum in c.','Change 20 to 7.','Multiply the sum by 2.','Make the result 42 without changing a.'],
 ['Decisions','The comparison chooses which block runs. Only one branch prints.','Try a negative number.','Change the threshold to 10.','Add a separate case for zero.'],
 ['Loops & counters','Each pass updates a running total. The loop stops before 5.','Change the upper bound to 6.','Sum the first nine positive integers.','Only add even numbers.'],
 ['Indexed arrays','Index zero is the first cell. The temporary variable keeps the first value safe.','Change a cell and step through the swap.','Swap the middle two cells.','Reverse all four cells.'],
 ['Recursive calls','Each call gets a separate n. At 1 the function returns and waiting multiplications resume.','Step into factorial with n = 3.','Compute 5 factorial.','Change the function to sum 1 through n.'],
 ['Linked nodes','Each value has an index. next stores the following index and -1 ends the chain. This is an indexed list.','Change head to 1.','Skip the second node.','Reverse the links and update head.'],
 ['Stack','A stack removes the most recently added item. count marks the next free cell.','Watch count decrease before the read.','Push a third number.','Print all entries in reverse order.'],
 ['Binary tree','left and right contain child indices. A missing child is -1.','Start at the right child.','Print the root and both children.','Visit left, root, then right.'],
 ['Linear search','Compare each cell with the target. Stop on the first match.','Search for 8.','Try a missing value.','Print -1 if the search fails.'],
 ['Bubble sort','Adjacent values exchange places when out of order. Each pass moves a large value right.','Start with a sorted array.','Sort in descending order.','Count the swaps.']
]
const patterns=['Square','Triangle','Inverted','Pyramid','Diamond','Numbers','Alphabet','Hollow','Pascal','Floyd']
function lesson(L,index,pattern=-1,n=4){
 const py=L==='python',j=L==='java',c=L==='c',cpp=L==='cpp'
 const indent=s=>s.split('\n').map(l=>'    '+l).join('\n')
 const block=(h,b)=>h+(py?':\n':' {\n')+indent(b)+(py?'':'\n}')
 const end=py?'':';',set=(k,v,newVar=true)=>(!py&&newVar?'int ':'')+k+' = '+v+end
 const arr=(k,v)=>py?k+' = ['+v+']':(j?'int[] '+k:'int '+k+'['+v.split(',').length+']')+' = {'+v+'};'
 const loop=(k,start,stop,b)=>block(py?'for '+k+' in range('+start+', '+stop+')':'for (int '+k+' = '+start+'; '+k+' < '+stop+'; '+k+'++)',b)
 const cond=(q,a,b)=>block(py?'if '+q:'if ('+q+')',a)+(b?'\n'+block('else',b):'')
 const out=(v,nl=true)=>py?'print('+v+(nl?'':', end=""')+')':j?'System.out.print'+(nl?'ln':'')+'('+v+');':cpp?'cout << '+v+(nl?' << endl':'')+';':'printf("'+(v.startsWith('"')?'%s':v.startsWith('(char)')?'%c':'%d')+(nl?'\\n':'')+'", '+v+');'
 let fn='',s=''
 const join=(...a)=>a.join('\n'),a=arr('data','8, 3, 6, 1')
 if(pattern>=0){
  const p=pattern
  let term=p===5?'j + 1':p===6?py?'chr(65 + j)':'(char)(65 + j)':p===9?'number':p===8?'item':'"*"'
  let print=out(term,false)
  if(p===7)print=cond(['i == 0','j == 0','i == n - 1','j == n - 1'].join(py?' or ':' || '),print,out('" "',false))
  if(p===8)print=join(print,out('" "',false),set('item','item * (i - j) '+(py?'//':'/')+' (j + 1)',false))
  if(p===9)print=join(print,out('" "',false),set('number','number + 1',false))
  let row=[]
  if(p===3||p===4){
   row.push(set('width','i + 1'))
   if(p===4)row.push(cond('i >= n',set('width','2 * n - 1 - i',false)))
   row.push(loop('space','0','n - width',out('" "',false)))
  }
  if(p===8)row.push(set('item','1'))
  row.push(loop('j','0',p===0||p===7?'n':p===2?'n - i':p===3||p===4?'2 * width - 1':'i + 1',print),out('""'))
  s=join(set('n',n),...(p===9?[set('number',1)]:[]),loop('i','0',p===4?'2 * n - 1':'n',join(...row)))
 }else switch(index){
  case 0:s=join(out('"Hello!"'),out('3 + 2'));break
  case 1:s=join(set('a',10),set('b',20),set('c','a + b'),out('c'));break
  case 2:s=join(set('x',4),cond('x > 0',out('"Positive"'),out('"Zero or negative"')));break
  case 3:s=join(set('total',0),loop('i',1,5,set('total','total + i',false)),out('total'));break
  case 4:s=join(a,set('temp','data[0]'),set('data[0]','data[3]',false),set('data[3]','temp',false),out('data[0]'));break
  case 5:fn=block(py?'def factorial(n)':(j?'static ':'')+'int factorial(int n)',join(cond('n <= 1','return 1'+end),'return n * factorial(n - 1)'+end))+'\n\n';s=join(set('answer','factorial(4)'),out('answer'));break
  case 6:s=join(a,arr('next','1, 2, 3, -1'),set('head',0),set('node','head'),block(py?'while node != -1':'while (node != -1)',join(out('data[node]'),set('node','next[node]',false))));break
  case 7:s=join(arr('stack','0, 0, 0'),set('count',0),...[5,9].flatMap(v=>[set('stack[count]',v,false),set('count','count + 1',false)]),set('count','count - 1',false),out('stack[count]'));break
  case 8:s=join(arr('data','5, 2, 9'),arr('left','1, -1, -1'),arr('right','2, -1, -1'),set('root',0),out('data[left[root]]'));break
  case 9:s=join(a,set('target',6),loop('i',0,4,cond('data[i] == target',join(out('i'),'break'+end))));break
  case 10:s=join(a,loop('i',0,3,loop('j',0,'3 - i',cond('data[j] > data[j + 1]',join(set('temp','data[j]'),set('data[j]','data[j + 1]',false),set('data[j + 1]','temp',false))))),loop('k',0,4,out('data[k]')))
 }
 return py?fn+s:j?block('public class Main',fn+block('public static void main(String[] args)',s)):(c?'#include <stdio.h>':'#include <iostream>\nusing namespace std;')+'\n\n'+fn+block('int main()',s+'\nreturn 0;')
}

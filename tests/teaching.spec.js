const {test,expect}=require('@playwright/test')
const site=process.env.LENS_TEST_URL||'http://localhost:8000/'
async function run(page,language,source,input,expected,visual=true){
 await page.goto(site+'#/syntax/'+language)
 await page.getByLabel('Workspace options').click()
 await page.getByLabel('Mode').selectOption('teacher')
 await page.getByLabel('Workspace options').click()
 await page.locator('.cm-content').click()
 await page.keyboard.press('Control+a')
 await page.keyboard.insertText(source)
 if(input){
  await page.locator('#standard-input').fill(input)
 }
 await page.getByRole('button',{name:visual?'Visualize':'Run',exact:true}).click()
 if(visual){
  await page.waitForFunction(()=>document.querySelector('.problem')||document.querySelector('.rail input').max!=='0',null,{timeout:56000})
  if(await page.locator('.problem').count())throw Error(await page.locator('.problem').innerText())
  await page.locator('.rail input').press('End')
 }
 await expect.poll(async()=>await page.getByTestId('output').textContent()||await page.locator('.problem').first().textContent({timeout:120}).catch(()=>''),{timeout:50000}).toBe(expected)
}
const graph=`import heapq

def dijkstra(graph, start):
    dist = {
        node: float('inf')
        for node in graph
    }

    dist[start] = 0
    pq = [(0, start)]

    while pq:
        cost, node = heapq.heappop(pq)

        if cost > dist[node]:
            continue

        for neighbor, weight in graph[node]:
            new_cost = cost + weight

            if new_cost < dist[neighbor]:
                dist[neighbor] = new_cost

                heapq.heappush(
                    pq,
                    (new_cost, neighbor)
                )

    return dist

graph = {
    'A': [('B', 4), ('C', 2)],
    'B': [('A', 4), ('C', 1), ('D', 5)],
    'C': [('A', 2), ('B', 1), ('D', 8)],
    'D': [('B', 5), ('C', 8)]
}

print(dijkstra(graph, 'A'))`
test.setTimeout(120000)
test('multiline Dijkstra in local Teaching',async({page})=>{
 await run(page,'python',graph,'',"{'A': 0, 'B': 3, 'C': 2, 'D': 8}\n")
 await page.getByLabel('More controls').click()
 await page.getByLabel('Previous iteration',{exact:true}).click()
 await expect(page.locator('[data-variable=dist]')).toBeVisible()
})
test('javac Scanner, newline and imports in local Teaching',async({page})=>{
 await run(page,'java',`import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int a = sc.nextInt();
        int b = sc.nextInt();
        System.out.println(a + b);
        System.out.println(sc.nextLine());
        sc.close();
    }
}`,'23 19 rest\n','42\n rest\n')
 await expect(page.locator('[data-variable=a]')).toContainText('23')
 for(const [l,,s,i,w] of require('./v3_fixtures.json').filter(x=>x[0]==='java'))await run(page,l,s,i,w)
})

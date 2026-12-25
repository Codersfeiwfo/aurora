const openService = document.querySelector("#openservice");
if (openService) openService.onclick = () => {
    document.querySelector("#service-body")?.classList.toggle('active')
}

document.querySelectorAll('.sub-service').forEach((item) => {
    item.onclick = () => {
        document.querySelectorAll('.sub-service').forEach((itemClose) => {itemClose.classList.remove('active')})
        document.querySelectorAll('.service-data').forEach((itemClose) => {itemClose.classList.remove('active')})
                
        document.querySelector(`.service-data[data-itemid="${item.getAttribute('data-itemid')}"]`).classList.add('active')
        item.classList.add('active')

    }
})

let pricesList = [];


document.addEventListener('click', function(event) {
    if (!event.target.closest('.popup-btns') && !event.target.closest('.op-right') && document.querySelector(".popup-btns")?.classList.contains('active')) {
        document.querySelector(".popup-btns").classList.remove('active')
    }
});


document.addEventListener('DOMContentLoaded', function() {

    const opRight = document.querySelector(".op-right");
    if (opRight) opRight.onclick = () => {
        document.querySelector(".popup-btns")?.classList.add('active')
    }

    Promise.resolve(new Response('[]'))
        .then(response => response.json())
        .then(data => {
            pricesList = data;
        })
        .catch(error => {
            console.error('Ошибка при получении данных из get_prices.php:', error);
        });


    document.querySelectorAll('.price-search').forEach((item) => {
        let resultList = [];

        const priceSearchInput = item.querySelector('input')

        priceSearchInput.addEventListener('input', function() {
            const searchValue = priceSearchInput.value.trim().toLowerCase();
            const resultWrapper = item.querySelector(".price-search__body")

            if(searchValue.length >= 3){
                const filtered = pricesList.filter(item => 
                    item.NAME && item.NAME.toLowerCase().includes(searchValue)
                );
                // Здесь можно что-то сделать с filtered, например, вывести в консоль:
   
                if(filtered.length){
                    console.log("1")
                    resultWrapper.setAttribute('style', '')
                }else{
                    console.log("2")
                    resultWrapper.setAttribute('style', 'display: none')
                }

                resultWrapper.innerHTML = ""
                
                filtered.forEach((priceItem) => {
                    resultWrapper.innerHTML += `<a href="/tseny/#pr_${priceItem.ID}">${priceItem.NAME}</a>`
                })   
            }else{
                resultWrapper.setAttribute('style', 'display: none')
            }
        });
    });
})

document.querySelectorAll(".open-search").forEach((item) => {
    item.onclick = () => {
        document.querySelector(".header-search").classList.add('active')
    } 
})

document.querySelector(".header-search__close svg").onclick = () => {
    document.querySelector(".header-search").classList.remove('active')
} 
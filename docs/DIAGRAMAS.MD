# Diagramas do Projeto

## 1. Diagrama de Classes (domínio e padrões)

```mermaid
classDiagram
    class Produto {
        +Number id
        +String nome
        +String categoria
        +Number preco
        +Number tempoPreparoMinutos
        +Boolean ativo
        +validar(dados)$
        +atualizar(dados)
    }

    class ItemPedido {
        +Number produtoId
        +String nomeProduto
        +Number precoUnitario
        +Number quantidade
        +Number tempoPreparoMinutos
        +Number subtotal
    }

    class Pedido {
        +Number id
        +String clienteNome
        +String status
        +String criadoEm
        +Number valorTotal
        +Number desconto
        +Number valorFinal
        +Number tempoPreparoEstimado
        +avancarStatus(novoStatus)
        +reconstruir(dados)$
    }

    class DiscountStrategy {
        <<interface>>
        +calcular(valorTotal)
    }
    class NoDiscountStrategy {
        +calcular(valorTotal)
    }
    class PercentageThresholdDiscountStrategy {
        +Number threshold
        +Number percentage
        +calcular(valorTotal)
    }

    class ItemPedidoFactory {
        +criar(produto, quantidade)$
    }

    class PedidoObserver {
        <<interface>>
        +notificar(pedido, statusAnterior)
    }
    class ConsoleLogObserver {
        +notificar(pedido, statusAnterior)
    }
    class PedidoStatusNotifier {
        +inscrever(observer)
        +notificar(pedido, statusAnterior)
    }

    class IProdutoRepository {
        <<interface>>
        +salvar(produto)
        +buscarPorId(id)
        +listarTodos()
        +atualizar(produto)
        +deletar(id)
    }
    class IPedidoRepository {
        <<interface>>
        +salvar(pedido)
        +buscarPorId(id)
        +listarTodos()
        +atualizar(pedido)
    }

    class PrismaProdutoRepository {
        -PrismaClient prisma
    }
    class PrismaPedidoRepository {
        -PrismaClient prisma
    }
    class PrismaDatabase {
        -PrismaClient instance$
        +getInstance()$
        +desconectar()$
    }

    Pedido "1" *-- "1..*" ItemPedido : contém
    ItemPedido ..> Produto : snapshot de
    Pedido ..> DiscountStrategy : usa
    DiscountStrategy <|.. NoDiscountStrategy
    DiscountStrategy <|.. PercentageThresholdDiscountStrategy
    ItemPedidoFactory ..> Produto : lê
    ItemPedidoFactory ..> ItemPedido : cria
    PedidoObserver <|.. ConsoleLogObserver
    PedidoStatusNotifier o-- PedidoObserver : notifica
    IProdutoRepository <|.. PrismaProdutoRepository
    IPedidoRepository <|.. PrismaPedidoRepository
    PrismaProdutoRepository ..> PrismaDatabase : usa
    PrismaPedidoRepository ..> PrismaDatabase : usa
    PrismaProdutoRepository ..> Produto : devolve
    PrismaPedidoRepository ..> Pedido : reconstitui
```

## 2. Diagrama de Arquitetura (camadas / pacotes)

```mermaid
flowchart TB
    Cliente(["Cliente: Postman / Swagger UI"])

    subgraph interfaces ["interfaces (porta de entrada HTTP)"]
        Rotas["routes + middlewares<br/>validate, errorHandler, notFound"]
        Controllers["controllers<br/>ProdutoController, PedidoController"]
        Validators["validators (Zod)"]
    end

    subgraph application ["application (casos de uso)"]
        UseCases["useCases<br/>Criar/Listar/Buscar/Atualizar/Deletar Produto<br/>Criar/Listar/Buscar Pedido, AtualizarStatus"]
    end

    subgraph domain ["domain (regras de negócio puras)"]
        Entities["entities<br/>Produto, ItemPedido, Pedido"]
        Patterns["strategies, factories, observers"]
        RepoInterfaces["repositories<br/>IProdutoRepository, IPedidoRepository"]
    end

    subgraph infrastructure ["infrastructure (detalhes técnicos)"]
        RepoImpl["repositories<br/>PrismaProdutoRepository, PrismaPedidoRepository"]
        Db["database<br/>PrismaDatabase (Singleton)"]
    end

    Sqlite[("SQLite<br/>prisma/dev.db")]

    Container["container.js<br/>(Composition Root: injeção de dependência)"]

    Cliente --> Rotas
    Rotas --> Validators
    Rotas --> Controllers
    Controllers --> UseCases
    UseCases --> Entities
    UseCases --> Patterns
    UseCases --> RepoInterfaces
    RepoImpl -. implementa .-> RepoInterfaces
    RepoImpl --> Db
    Container -. monta e injeta .-> Controllers
    Container -. monta e injeta .-> UseCases
    Container -. monta e injeta .-> RepoImpl
    Db --> Sqlite
```

**Regra de dependência:** as setas apontam sempre para dentro. O `domain` não conhece `application`, `interfaces` nem `infrastructure`. A infraestrutura só aparece ligada ao domínio pela seta pontilhada "implementa".